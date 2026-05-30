import React, { useState } from 'react';
import { Form, Input, Button, Card, message } from 'antd';
import { UserOutlined, LockOutlined, LoginOutlined } from '@ant-design/icons';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { authApi } from '../api';
import { useAuthStore } from '../store/authStore';

interface LoginFormValues {
  username: string;
  password: string;
}

export const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore((state) => state.login);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const from = (location.state as any)?.from?.pathname || '/dashboard';

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (values: LoginFormValues) => {
    setLoading(true);
    try {
      const response = await authApi.login(values.username, values.password);
      login(response.data.access_token);
      message.success('登录成功');
      navigate(from, { replace: true });
    } catch (error: any) {
      message.error(error.response?.data?.detail || '登录失败，请检查用户名和密码');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-paper-200 to-paper-400">
      <div className="absolute inset-0 opacity-10">
        <div
          className="w-full h-full"
          style={{
            backgroundImage: `repeating-linear-gradient(
              45deg,
              #8b4513,
              #8b4513 1px,
              transparent 1px,
              transparent 20px
            )`,
          }}
        />
      </div>
      <Card
        className="w-full max-w-md mx-4 relative z-10"
        style={{
          boxShadow: '0 20px 60px rgba(139, 69, 19, 0.3)',
          borderRadius: '16px',
        }}
      >
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-paper-600 to-paper-800 flex items-center justify-center">
            <span className="text-4xl">📜</span>
          </div>
          <h1 className="text-3xl font-bold text-paper-800 mb-2">宣纸捞纸手艺</h1>
          <p className="text-paper-600">管理系统</p>
        </div>

        <Form
          name="login"
          initialValues={{ username: 'admin', password: 'admin123' }}
          onFinish={handleSubmit}
          size="large"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="用户名"
              autoComplete="username"
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="密码"
              autoComplete="current-password"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              className="w-full h-12 text-base font-medium"
              loading={loading}
              icon={<LoginOutlined />}
              style={{
                background: 'linear-gradient(135deg, #8b4513 0%, #a0522d 100%)',
                border: 'none',
              }}
            >
              登录系统
            </Button>
          </Form.Item>
        </Form>

        <p className="text-center text-gray-400 text-sm">
          默认账号: admin / admin123
        </p>
      </Card>
    </div>
  );
};
