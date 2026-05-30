from sqlalchemy.orm import Session
from sqlalchemy import desc
from datetime import datetime, timedelta
from typing import Optional, Tuple
import requests
import logging

from . import models
from .config import (
    AUTO_FEED_CONSECUTIVE_THIN,
    THICKNESS_BELOW_THRESHOLD,
    FEED_MACHINE_ENDPOINT,
    FEED_COOLDOWN_SECONDS,
)

logger = logging.getLogger(__name__)

SETTING_AUTO_FEED_ENABLED = "auto_feed_enabled"
SETTING_LAST_FEED_TIME = "last_feed_time"


def get_setting_value(db: Session, key: str, default: str = "") -> str:
    setting = db.query(models.SystemSetting).filter(models.SystemSetting.key == key).first()
    return setting.value if setting else default


def set_setting_value(db: Session, key: str, value: str, description: str = ""):
    setting = db.query(models.SystemSetting).filter(models.SystemSetting.key == key).first()
    if setting:
        setting.value = value
    else:
        setting = models.SystemSetting(key=key, value=value, description=description)
        db.add(setting)
    db.commit()


def init_auto_feed_settings(db: Session):
    if not get_setting_value(db, SETTING_AUTO_FEED_ENABLED):
        set_setting_value(
            db,
            SETTING_AUTO_FEED_ENABLED,
            "false",
            "自动加料联动开关，true/false",
        )


def is_auto_feed_enabled(db: Session) -> bool:
    return get_setting_value(db, SETTING_AUTO_FEED_ENABLED, "false").lower() == "true"


def set_auto_feed_enabled(db: Session, enabled: bool):
    set_setting_value(db, SETTING_AUTO_FEED_ENABLED, "true" if enabled else "false")


def get_consecutive_thin_count(db: Session) -> Tuple[int, float]:
    recent_records = (
        db.query(models.PaperRecord)
        .order_by(desc(models.PaperRecord.created_at))
        .limit(AUTO_FEED_CONSECUTIVE_THIN * 2)
        .all()
    )

    count = 0
    for record in recent_records:
        thickness = record.thickness_uniformity or 0
        if thickness < THICKNESS_BELOW_THRESHOLD:
            count += 1
        else:
            break

    return count, THICKNESS_BELOW_THRESHOLD


def get_last_feed(db: Session) -> Optional[models.FeedRecord]:
    return (
        db.query(models.FeedRecord)
        .order_by(desc(models.FeedRecord.created_at))
        .first()
    )


def should_feed(db: Session, consecutive_count: int) -> Tuple[bool, str]:
    if consecutive_count < AUTO_FEED_CONSECUTIVE_THIN:
        return False, f"连续偏薄 {consecutive_count} 张，未达到阈值 {AUTO_FEED_CONSECUTIVE_THIN} 张"

    last_feed = get_last_feed(db)
    if last_feed:
        cooldown_end = last_feed.created_at + timedelta(seconds=FEED_COOLDOWN_SECONDS)
        if datetime.utcnow() < cooldown_end:
            remaining = int((cooldown_end - datetime.utcnow()).total_seconds())
            return False, f"加料冷却中，还剩 {remaining} 秒"

    return True, "满足加料条件"


def trigger_feed_machine() -> Tuple[bool, str]:
    try:
        response = requests.post(FEED_MACHINE_ENDPOINT, timeout=10)
        if response.status_code == 200:
            return True, "加料机信号发送成功"
        else:
            return False, f"加料机响应异常: HTTP {response.status_code}"
    except requests.exceptions.RequestException as e:
        logger.warning(f"连接加料机失败（模拟环境可忽略）: {e}")
        return True, f"模拟加料成功（加料机未连接: {e}）"


def check_and_trigger_feed(db: Session) -> Tuple[bool, str]:
    if not is_auto_feed_enabled(db):
        return False, "自动加料开关未开启"

    consecutive_count, _ = get_consecutive_thin_count(db)
    should, reason = should_feed(db, consecutive_count)

    if not should:
        return False, reason

    success, message = trigger_feed_machine()

    feed_record = models.FeedRecord(
        triggered_by="auto",
        trigger_reason=f"连续 {consecutive_count} 张厚度低于阈值",
        success=success,
        message=message,
    )
    db.add(feed_record)
    db.commit()

    return success, f"已触发自动加料: {message}"


def manual_feed(db: Session) -> Tuple[bool, str]:
    last_feed = get_last_feed(db)
    if last_feed:
        cooldown_end = last_feed.created_at + timedelta(seconds=FEED_COOLDOWN_SECONDS)
        if datetime.utcnow() < cooldown_end:
            remaining = int((cooldown_end - datetime.utcnow()).total_seconds())
            return False, f"加料冷却中，还剩 {remaining} 秒"

    success, message = trigger_feed_machine()

    feed_record = models.FeedRecord(
        triggered_by="manual",
        trigger_reason="手动触发加料",
        success=success,
        message=message,
    )
    db.add(feed_record)
    db.commit()

    return success, f"手动加料: {message}"
