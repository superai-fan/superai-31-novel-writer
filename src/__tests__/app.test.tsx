import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from '../App';

describe('SuperAI 故事大纲坊桌面工作台', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('初始状态呈现优雅空态，无预塞假数据，并提供新建作品与载入示例数据按钮', () => {
    render(<App />);
    expect(screen.getByText('欢迎来到 SuperAI 故事大纲坊')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '新建作品' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '载入示例数据' })).toBeInTheDocument();
    expect(screen.queryByText('长安夜行录：朱雀谜案')).not.toBeInTheDocument();
  });

  it('支持新建作品并在沉浸写作器中使用斜杠指令快捷插入模板', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '新建作品' }));

    const titleInput = screen.getByLabelText('作品名称');
    fireEvent.change(titleInput, { target: { value: '青云剑歌' } });
    fireEvent.click(screen.getByRole('button', { name: '创建并进入写作' }));

    expect(screen.getByText('青云剑歌')).toBeInTheDocument();

    // 打开斜杠指令菜单并插入场景头
    fireEvent.click(screen.getByRole('button', { name: /斜杠指令插入/ }));
    fireEvent.click(screen.getByText('场景头'));

    const editor = screen.getByLabelText('章节正文编辑器') as HTMLTextAreaElement;
    expect(editor.value).toContain('【场景：');
  });

  it('支持一键载入示例数据、切换防吃书体检与短剧分镜拆解', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '载入示例数据' }));

    expect(screen.getByText('长安夜行录：朱雀谜案')).toBeInTheDocument();

    // 切换到防吃书体检视图
    fireEvent.click(screen.getByRole('button', { name: /防吃书体检/ }));
    expect(screen.getByText('离线防吃书一致性体检报告')).toBeInTheDocument();
    expect(screen.getByText(/已故角色「顾明远」在后续章节异常出场/)).toBeInTheDocument();

    // 切换到短剧分镜表并执行智能拆解
    fireEvent.click(screen.getByRole('button', { name: /短剧分镜表/ }));
    fireEvent.click(screen.getByRole('button', { name: /从章节智能拆解分镜/ }));
    expect(screen.getByText(/导出分镜表/)).toBeInTheDocument();
  });

  it('设置弹窗所有凭据默认为空、密码框脱敏且支持 Esc 关闭', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '打开偏好设置' }));

    expect(screen.getByRole('dialog', { name: '偏好与服务设置' })).toBeInTheDocument();

    const localInput = screen.getByLabelText('本地写作辅助服务地址') as HTMLInputElement;
    const modelUrlInput = screen.getByLabelText('模型服务地址') as HTMLInputElement;
    const modelKeyInput = screen.getByLabelText('模型访问密钥') as HTMLInputElement;
    const voiceKeyInput = screen.getByLabelText('语音配音访问密钥') as HTMLInputElement;
    const voiceSecretInput = screen.getByLabelText('语音配音安全密钥') as HTMLInputElement;
    const videoKeyInput = screen.getByLabelText('分镜视觉生成密钥') as HTMLInputElement;

    expect(localInput.value).toBe('');
    expect(localInput.placeholder).toBe('http://127.0.0.1:11434/v1');
    expect(modelUrlInput.value).toBe('');
    expect(modelUrlInput.placeholder).toBe('https://api.example.com/v1');

    for (const secretInput of [modelKeyInput, voiceKeyInput, voiceSecretInput, videoKeyInput]) {
      expect(secretInput.value).toBe('');
      expect(secretInput.type).toBe('password');
    }

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: '偏好与服务设置' })).not.toBeInTheDocument();
  });
});
