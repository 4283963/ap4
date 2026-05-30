from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, Date, cast, desc
from datetime import datetime, date
from typing import List, Optional
import os
import uuid
import cv2

from .database import get_db
from . import models, schemas
from .auth import get_current_user, verify_password, create_access_token, init_default_user
from .algorithm import analyzer
from .config import UPLOAD_DIR, MAX_IMAGE_SIZE, MIN_IMAGE_WIDTH, MIN_IMAGE_HEIGHT, MAX_IMAGE_WIDTH, MAX_IMAGE_HEIGHT
from .auto_feed import init_auto_feed_settings, is_auto_feed_enabled, set_auto_feed_enabled
from .auto_feed import get_consecutive_thin_count, get_last_feed, check_and_trigger_feed, manual_feed
from .config import THICKNESS_BELOW_THRESHOLD, AUTO_FEED_CONSECUTIVE_THIN

router = APIRouter(prefix="/api")


@router.on_event("startup")
def startup_event():
    db = next(get_db())
    models.Base.metadata.create_all(bind=db.get_bind())
    init_default_user(db)
    init_auto_feed_settings(db)
    db.close()


@router.post("/auth/login", response_model=schemas.Token)
def login(request: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == request.username).first()
    if not user or not verify_password(request.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户名或密码错误",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/auth/me", response_model=schemas.User)
def get_me(current_user: models.User = Depends(get_current_user)):
    return current_user


@router.get("/masters", response_model=List[schemas.Master])
def list_masters(
    skip: int = 0,
    limit: int = 100,
    is_active: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    query = db.query(models.Master)
    if is_active is not None:
        query = query.filter(models.Master.is_active == is_active)
    masters = query.offset(skip).limit(limit).all()
    return masters


@router.post("/masters", response_model=schemas.Master)
def create_master(
    master: schemas.MasterCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    existing = db.query(models.Master).filter(
        (models.Master.name == master.name) |
        (models.Master.employee_id == master.employee_id)
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="师傅姓名或工号已存在")

    db_master = models.Master(**master.dict())
    db.add(db_master)
    db.commit()
    db.refresh(db_master)
    return db_master


@router.get("/masters/{master_id}", response_model=schemas.Master)
def get_master(
    master_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    master = db.query(models.Master).filter(models.Master.id == master_id).first()
    if not master:
        raise HTTPException(status_code=404, detail="师傅不存在")
    return master


@router.put("/masters/{master_id}", response_model=schemas.Master)
def update_master(
    master_id: int,
    master_update: schemas.MasterUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    master = db.query(models.Master).filter(models.Master.id == master_id).first()
    if not master:
        raise HTTPException(status_code=404, detail="师傅不存在")

    update_data = master_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(master, key, value)

    db.commit()
    db.refresh(master)
    return master


@router.delete("/masters/{master_id}")
def delete_master(
    master_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    master = db.query(models.Master).filter(models.Master.id == master_id).first()
    if not master:
        raise HTTPException(status_code=404, detail="师傅不存在")
    master.is_active = False
    db.commit()
    return {"message": "删除成功"}


@router.post("/records/upload")
async def upload_record(
    master_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    master = db.query(models.Master).filter(
        models.Master.id == master_id,
        models.Master.is_active == True
    ).first()
    if not master:
        raise HTTPException(status_code=404, detail="师傅不存在或已停用")

    file_ext = os.path.splitext(file.filename)[1]
    if file_ext.lower() not in ['.jpg', '.jpeg', '.png', '.bmp']:
        raise HTTPException(status_code=400, detail="只支持 JPG, JPEG, PNG, BMP 格式图片")

    contents = await file.read()
    file_size = len(contents)

    if file_size == 0:
        raise HTTPException(status_code=400, detail="上传的图片为空文件")

    if file_size > MAX_IMAGE_SIZE:
        raise HTTPException(
            status_code=400,
            detail=f"图片大小超出限制，最大允许 {MAX_IMAGE_SIZE // (1024 * 1024)}MB，当前 {round(file_size / (1024 * 1024), 1)}MB"
        )

    filename = f"{uuid.uuid4()}{file_ext.lower()}"
    file_path = os.path.join(UPLOAD_DIR, filename)

    with open(file_path, "wb") as f:
        f.write(contents)

    probe = cv2.imread(file_path)
    if probe is None:
        os.remove(file_path)
        raise HTTPException(status_code=400, detail="无法解析图片文件，请确认图片未损坏")

    img_h, img_w = probe.shape[:2]
    if img_w < MIN_IMAGE_WIDTH or img_h < MIN_IMAGE_HEIGHT:
        os.remove(file_path)
        raise HTTPException(
            status_code=400,
            detail=f"图片分辨率过低，最小要求 {MIN_IMAGE_WIDTH}x{MIN_IMAGE_HEIGHT}，当前 {img_w}x{img_h}"
        )

    if img_w > MAX_IMAGE_WIDTH or img_h > MAX_IMAGE_HEIGHT:
        scale = min(MAX_IMAGE_WIDTH / img_w, MAX_IMAGE_HEIGHT / img_h)
        new_w = int(img_w * scale)
        new_h = int(img_h * scale)
        resized = cv2.resize(probe, (new_w, new_h), interpolation=cv2.INTER_AREA)
        cv2.imwrite(file_path, resized)

    analysis_result = analyzer.analyze(file_path)

    if not analysis_result["success"]:
        raise HTTPException(status_code=500, detail=analysis_result["error"])

    db_record = models.PaperRecord(
        master_id=master_id,
        image_path=filename,
        thickness_uniformity=analysis_result["thickness_uniformity"],
        viscosity_score=analysis_result["viscosity_score"],
        water_flow_score=analysis_result["water_flow_score"],
        overall_score=analysis_result["overall_score"],
        is_qualified=analysis_result["is_qualified"],
        analysis_result=analysis_result["analysis_result"]
    )
    db.add(db_record)
    db.commit()
    db.refresh(db_record)

    feed_success, feed_message = check_and_trigger_feed(db)

    return {
        "success": True,
        "record": {
            "id": db_record.id,
            "master_id": db_record.master_id,
            "master_name": master.name,
            "thickness_uniformity": db_record.thickness_uniformity,
            "viscosity_score": db_record.viscosity_score,
            "water_flow_score": db_record.water_flow_score,
            "overall_score": db_record.overall_score,
            "is_qualified": db_record.is_qualified,
            "analysis_result": db_record.analysis_result,
            "created_at": db_record.created_at
        },
        "auto_feed": {
            "triggered": feed_success,
            "message": feed_message
        }
    }


@router.get("/records", response_model=List[schemas.PaperRecord])
def list_records(
    skip: int = 0,
    limit: int = 100,
    master_id: Optional[int] = None,
    is_qualified: Optional[bool] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    query = db.query(models.PaperRecord).order_by(models.PaperRecord.created_at.desc())

    if master_id:
        query = query.filter(models.PaperRecord.master_id == master_id)
    if is_qualified is not None:
        query = query.filter(models.PaperRecord.is_qualified == is_qualified)
    if date_from:
        query = query.filter(cast(models.PaperRecord.created_at, Date) >= datetime.strptime(date_from, "%Y-%m-%d").date())
    if date_to:
        query = query.filter(cast(models.PaperRecord.created_at, Date) <= datetime.strptime(date_to, "%Y-%m-%d").date())

    records = query.offset(skip).limit(limit).all()
    return records


@router.get("/records/{record_id}", response_model=schemas.PaperRecord)
def get_record(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    record = db.query(models.PaperRecord).filter(models.PaperRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="记录不存在")
    return record


@router.get("/records/image/{filename}")
def get_record_image(filename: str):
    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="图片不存在")
    return FileResponse(file_path)


@router.get("/stats/daily")
def get_daily_stats(
    days: int = 30,
    master_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    base_query = db.query(
        cast(models.PaperRecord.created_at, Date).label("date"),
        func.count(models.PaperRecord.id).label("total_count"),
        func.sum(func.cast(models.PaperRecord.is_qualified, models.Integer)).label("qualified_count"),
        func.avg(models.PaperRecord.overall_score).label("avg_score")
    )

    if master_id:
        base_query = base_query.filter(models.PaperRecord.master_id == master_id)

    daily_stats = base_query.group_by(
        cast(models.PaperRecord.created_at, Date)
    ).order_by("date").limit(days).all()

    result = []
    for stat in daily_stats:
        total = stat.total_count
        qualified = stat.qualified_count or 0
        result.append({
            "date": str(stat.date),
            "total_count": total,
            "qualified_count": qualified,
            "pass_rate": round(qualified / total * 100, 2) if total > 0 else 0,
            "avg_score": round(float(stat.avg_score or 0), 4)
        })
    return result


@router.get("/stats/masters")
def get_master_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    masters = db.query(models.Master).filter(models.Master.is_active == True).all()
    today = date.today()
    result = []

    for master in masters:
        all_records = db.query(models.PaperRecord).filter(
            models.PaperRecord.master_id == master.id
        ).all()

        today_records = db.query(models.PaperRecord).filter(
            models.PaperRecord.master_id == master.id,
            cast(models.PaperRecord.created_at, Date) == today
        ).all()

        total_count = len(all_records)
        qualified_count = sum(1 for r in all_records if r.is_qualified)
        avg_score = sum(r.overall_score for r in all_records) / total_count if total_count > 0 else 0

        today_count = len(today_records)
        today_qualified = sum(1 for r in today_records if r.is_qualified)

        result.append({
            "master_id": master.id,
            "master_name": master.name,
            "employee_id": master.employee_id,
            "experience_years": master.experience_years,
            "total_count": total_count,
            "qualified_count": qualified_count,
            "pass_rate": round(qualified_count / total_count * 100, 2) if total_count > 0 else 0,
            "avg_score": round(avg_score, 4),
            "today_count": today_count,
            "today_qualified": today_qualified,
            "today_pass_rate": round(today_qualified / today_count * 100, 2) if today_count > 0 else 0
        })

    return result


@router.get("/stats/summary")
def get_summary_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    today = date.today()

    today_records = db.query(models.PaperRecord).filter(
        cast(models.PaperRecord.created_at, Date) == today
    ).all()

    all_records = db.query(models.PaperRecord).all()

    today_total = len(today_records)
    today_qualified = sum(1 for r in today_records if r.is_qualified)

    total_count = len(all_records)
    qualified_count = sum(1 for r in all_records if r.is_qualified)

    active_masters = db.query(models.Master).filter(models.Master.is_active == True).count()

    recent_records = db.query(models.PaperRecord).order_by(
        models.PaperRecord.created_at.desc()
    ).limit(10).all()

    return {
        "today": {
            "total_count": today_total,
            "qualified_count": today_qualified,
            "pass_rate": round(today_qualified / today_total * 100, 2) if today_total > 0 else 0,
            "avg_score": round(sum(r.overall_score for r in today_records) / today_total, 4) if today_total > 0 else 0
        },
        "total": {
            "total_count": total_count,
            "qualified_count": qualified_count,
            "pass_rate": round(qualified_count / total_count * 100, 2) if total_count > 0 else 0,
            "avg_score": round(sum(r.overall_score for r in all_records) / total_count, 4) if total_count > 0 else 0
        },
        "active_masters": active_masters,
        "recent_records": [
            {
                "id": r.id,
                "master_name": r.master.name if r.master else "未知",
                "is_qualified": r.is_qualified,
                "overall_score": r.overall_score,
                "created_at": r.created_at
            }
            for r in recent_records
        ]
    }


@router.get("/auto-feed/status", response_model=schemas.AutoFeedStatus)
def get_auto_feed_status(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    enabled = is_auto_feed_enabled(db)
    consecutive_count, threshold = get_consecutive_thin_count(db)
    last_feed = get_last_feed(db)

    return {
        "enabled": enabled,
        "consecutive_thin_count": consecutive_count,
        "thickness_threshold": threshold,
        "last_feed_time": last_feed.created_at if last_feed else None,
        "last_feed_success": last_feed.success if last_feed else None
    }


@router.put("/auto-feed/toggle")
def toggle_auto_feed(
    request: schemas.SystemSettingUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    enabled = request.value.lower() == "true"
    set_auto_feed_enabled(db, enabled)
    return {
        "success": True,
        "enabled": enabled,
        "message": "自动加料已开启" if enabled else "自动加料已关闭"
    }


@router.post("/auto-feed/manual")
def trigger_manual_feed(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    success, message = manual_feed(db)
    return {
        "success": success,
        "message": message
    }


@router.get("/auto-feed/history")
def get_feed_history(
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    records = (
        db.query(models.FeedRecord)
        .order_by(desc(models.FeedRecord.created_at))
        .offset(skip)
        .limit(limit)
        .all()
    )
    return records
