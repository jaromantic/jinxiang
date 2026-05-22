// ========================
// 金工实习报告生成器 v1.4 - 主脚本
// 内置 API 配置，流式输出，进度条，登录验证
// ========================

// ===== 登录凭证（内置，不在界面显示）=====
const LOGIN_CREDS = {
  className: '无人机2401',
  name:      'zqh',
  password:  '123456789',
};

// ===== 内置 API 配置 =====
const API_CONFIG = {
  endpoint: 'https://api.iamhc.cn/v1/chat/completions',
  key:      'sk-cHFOHYITxg9Rjh05P7TlY8WkaGSceA4eua0xRyBWHnifVHcH',
  model:    'auto',
};

// ===== DOM 元素（登录相关）=====
const loginEl = {
  overlay:    document.getElementById('loginOverlay'),
  inputClass: document.getElementById('loginClass'),
  inputName:  document.getElementById('loginName'),
  inputPwd:   document.getElementById('loginPwd'),
  btnLogin:   document.getElementById('btnLogin'),
  errorMsg:   document.getElementById('loginError'),
};

// ===== DOM 元素（主界面）=====
const el = {
  appContainer:  document.getElementById('appContainer'),
  experimentName:    document.getElementById('experimentName'),
  experimentContent:  document.getElementById('experimentContent'),
  btnProcess:         document.getElementById('btnProcess'),
  loadingOverlay:     document.getElementById('loadingOverlay'),
  loadingText:        document.getElementById('loadingText'),
  loadingStep:        document.getElementById('loadingStep'),
  progressBar:        document.getElementById('progressBar'),
  resultSection:      document.getElementById('resultSection'),
  a4Page:            document.getElementById('a4Page'),
  a4Scroll:          document.getElementById('a4Scroll'),
  a4Title:           document.getElementById('a4Title'),
  a4Name:            document.getElementById('a4Name'),
  a4Date:            document.getElementById('a4Date'),
  btnDownload:        document.getElementById('btnDownload'),
  btnRegenerate:      document.getElementById('btnRegenerate'),
  // 第一板块
  b1Task:   document.getElementById('b1-task'),
  b1Flow:   document.getElementById('b1-flow'),
  b1Tech:   document.getElementById('b1-tech'),
  b1Safety:  document.getElementById('b1-safety'),
  // 第二板块
  b2Problem:      document.getElementById('b2-problem'),
  b2Solution:     document.getElementById('b2-solution'),
  b2Experience:   document.getElementById('b2-experience'),
  // 第三板块
  b3Skill:    document.getElementById('b3-skill'),
  b3Theory:   document.getElementById('b3-theory'),
  b3Career:   document.getElementById('b3-career'),
  b3Team:     document.getElementById('b3-team'),
  b3Safety:   document.getElementById('b3-safety'),
  // 第四板块
  b4Summary:  document.getElementById('b4-summary'),
  b4Suggest:  document.getElementById('b4-suggest'),
};

// ========================
// 初始化
// ========================
function init() {
  bindLoginEvents();
  // 主界面事件在登录成功后通过 bindAppEvents() 绑定
}

// ========================
// 登录事件绑定
// ========================
function bindLoginEvents() {
  loginEl.btnLogin.addEventListener('click', handleLogin);
  // 回车触发登录
  [loginEl.inputClass, loginEl.inputName, loginEl.inputPwd].forEach(input => {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleLogin();
    });
  });
}

// ========================
// 登录验证
// ========================
function handleLogin() {
  const cls  = loginEl.inputClass.value.trim();
  const name = loginEl.inputName.value.trim();
  const pwd  = loginEl.inputPwd.value;

  if (!cls || !name || !pwd) {
    showLoginError('请填写所有字段');
    return;
  }

  if (
    cls  !== LOGIN_CREDS.className ||
    name !== LOGIN_CREDS.name     ||
    pwd  !== LOGIN_CREDS.password
  ) {
    showLoginError('班级、姓名或密码错误');
    loginEl.inputPwd.value = '';
    return;
  }

  // 验证通过：隐藏登录界面，显示主界面
  loginEl.overlay.classList.add('hide');
  el.appContainer.classList.add('show');
  bindAppEvents();
}

function showLoginError(msg) {
  loginEl.errorMsg.textContent = msg;
  loginEl.errorMsg.classList.add('show');
  setTimeout(() => loginEl.errorMsg.classList.remove('show'), 2500);
}

// ========================
// 主界面事件绑定（登录后调用）
// ========================
function bindAppEvents() {
  el.btnProcess.addEventListener('click', handleProcess);
  el.btnDownload.addEventListener('click', handleDownload);
  el.btnRegenerate.addEventListener('click', () => {
    el.resultSection.classList.remove('show');
    el.experimentContent.focus();
  });
}

// ========================
// 设置进度条
// ========================
function setProgress(pct, text) {
  el.progressBar.style.width = pct + '%';
  if (text) el.loadingStep.textContent = text;
}

// ========================
// 生成报告（流式）
// ========================
async function handleProcess() {
  const name    = el.experimentName.value.trim();
  const content = el.experimentContent.value.trim();

  if (!name)    { alert('请填写实验名称'); return; }
  if (!content)  { alert('请填写实验大致内容'); return; }

  el.loadingOverlay.classList.add('show');
  el.btnProcess.disabled = true;
  setProgress(0, '准备中...');

  try {
    const systemPrompt = buildSystemPrompt();
    const userPrompt   = buildUserPrompt(name, content);

    setProgress(10, '正在整理实验内容...');

    // 调用 AI（流式）
    const rawText = await callAIStream(systemPrompt, userPrompt, (pct, text) => {
      setProgress(pct, text);
    });

    setProgress(90, '正在排版内容...');

    // 解析 JSON
    const parsed = parseAIResponse(rawText);

    // 填充到页面
    fillBoards(parsed, name);

    setProgress(100, '生成完成！');

    setTimeout(() => {
      el.loadingOverlay.classList.remove('show');
      el.resultSection.classList.add('show');
      el.resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 400);

  } catch (error) {
    el.loadingOverlay.classList.remove('show');
    alert('生成失败：' + error.message);
    console.error(error);
  } finally {
    el.btnProcess.disabled = false;
  }
}

// ========================
// 构建 system prompt（严格字数）
// ========================
function buildSystemPrompt() {
  return `你是金工实习报告撰写专家。用户会提供实验名称和大致内容，请你：
1. 先润色、补充用户描述，使其专业、流畅、有细节；
2. 严格按照以下 JSON 格式输出，不要输出任何其他文字。

输出格式（纯JSON，无代码块标记，无前缀后缀）：
{
  "第一板块": {
    "项目与任务": "40-60字，润色后内容",
    "操作流程": "40-60字，润色后内容",
    "技术要点": "40-60字，润色后内容",
    "安全规范": "40-60字，润色后内容"
  },
  "第二板块": {
    "遇到的问题": "40-60字，润色后内容",
    "解决办法": "40-60字，润色后内容",
    "学到的经验": "40-60字，润色后内容"
  },
  "第三板块": {
    "技能提升": "40-60字，润色后内容",
    "理论联系实际": "40-60字，润色后内容",
    "职业认知": "40-60字，润色后内容",
    "团队协作": "40-60字，润色后内容",
    "安全意识": "40-60字，润色后内容"
  },
  "第四板块": {
    "个人总结": "40-60字，润色后内容",
    "改进建议": "40-60字，润色后内容"
  }
}

重要要求：
- 每个字段内容严格控制在40-60字，语言精练，不啰嗦。
- 内容必须围绕"金工实习"（含车工、铣工、钳工、焊接、数控等）。
- 只输出纯JSON，禁止输出任何说明文字、前缀、后缀、代码块标记。`;
}

// ========================
// 构建 user prompt
// ========================
function buildUserPrompt(name, content) {
  return `实验名称：${name}\n实验大致内容：${content}\n\n请严格按照系统提示中的JSON格式输出，每个字段40-60字。`;
}

// ========================
// 流式调用 AI
// ========================
async function callAIStream(systemContent, userContent, onProgress) {
  const body = {
    model:       API_CONFIG.model,
    messages: [
      { role: 'system', content: systemContent },
      { role: 'user',   content: userContent },
    ],
    temperature: 0.7,
    max_tokens:  2500,
    stream:      true,
  };

  const response = await fetch(API_CONFIG.endpoint, {
    method:  'POST',
    headers: {
      'Content-Type':  'application/json',
      'Authorization': 'Bearer ' + API_CONFIG.key,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`HTTP ${response.status}：${errText.slice(0, 150)}`);
  }

  const reader    = response.body.getReader();
  const decoder   = new TextDecoder('utf-8');
  let   fullText  = '';
  let   recvLen   = 0;
  const ESTIMATED = 2500; // 预估总字符数

  onProgress(30, 'AI 正在生成报告...');

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    const lines  = chunk.split('\n').filter(l => l.trim() !== '');

    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const dataStr = line.replace(/^data:\s*/, '').trim();
      if (dataStr === '[DONE]') continue;

      try {
        const data  = JSON.parse(dataStr);
        const delta = data.choices?.[0]?.delta?.content;
        if (delta) {
          fullText += delta;
          recvLen  += delta.length;
          const pct = Math.min(30 + (recvLen / ESTIMATED) * 50, 80);
          onProgress(Math.round(pct), 'AI 正在生成报告...');
        }
      } catch {
        // 忽略无法解析的 chunk
      }
    }
  }

  onProgress(85, '正在解析数据...');
  return fullText;
}

// ========================
// 解析 AI 响应
// ========================
function parseAIResponse(rawText) {
  let text = rawText.trim();

  // 去除 markdown 代码块
  if (text.startsWith('```')) {
    const endIdx = text.lastIndexOf('```');
    if (endIdx > 3) {
      text = text.substring(text.indexOf('\n') + 1, endIdx).trim();
    }
    if (text.startsWith('json') || text.startsWith('JSON')) {
      text = text.substring(4).trim();
    }
  }

  // 尝试提取 JSON
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    text = jsonMatch[0];
  }

  try {
    return JSON.parse(text);
  } catch (e) {
    console.error('JSON解析失败，原始文本:', rawText.slice(0, 500));
    throw new Error('AI返回内容格式异常，请重试');
  }
}

// ========================
// 填充板块到页面
// ========================
function fillBoards(data, name) {
  const get = (obj, key, fallback = '') => {
    if (!obj || typeof obj !== 'object') return fallback;
    return obj[key] || fallback;
  };

  el.a4Name.textContent = '实验：' + name;
  el.a4Date.textContent = '日期：' + new Date().toLocaleDateString('zh-CN');

  // 第一板块
  const b1 = get(data, '第一板块');
  el.b1Task.textContent   = get(b1, '项目与任务');
  el.b1Flow.textContent   = get(b1, '操作流程');
  el.b1Tech.textContent   = get(b1, '技术要点');
  el.b1Safety.textContent = get(b1, '安全规范');

  // 第二板块
  const b2 = get(data, '第二板块');
  el.b2Problem.textContent    = get(b2, '遇到的问题');
  el.b2Solution.textContent   = get(b2, '解决办法');
  el.b2Experience.textContent = get(b2, '学到的经验');

  // 第三板块
  const b3 = get(data, '第三板块');
  el.b3Skill.textContent    = get(b3, '技能提升');
  el.b3Theory.textContent   = get(b3, '理论联系实际');
  el.b3Career.textContent   = get(b3, '职业认知');
  el.b3Team.textContent     = get(b3, '团队协作');
  el.b3Safety.textContent   = get(b3, '安全意识');

  // 第四板块
  const b4 = get(data, '第四板块');
  el.b4Summary.textContent = get(b4, '个人总结');
  el.b4Suggest.textContent = get(b4, '改进建议');
}

// ========================
// 下载为 A4 图片
// ========================
async function handleDownload() {
  el.btnDownload.disabled = true;
  el.btnDownload.textContent = '⏳ 生成图片中...';

  // 加截图模式：取消所有高度限制
  el.a4Page.classList.add('screenshot-mode');

  // 等待浏览器重新渲染
  await new Promise(r => setTimeout(r, 150));

  try {
    const fullHeight = el.a4Page.scrollHeight;

    const canvas = await html2canvas(el.a4Page, {
      scale:           2,
      useCORS:         true,
      backgroundColor:  '#ffffff',
      width:           794,
      height:          fullHeight,
      windowWidth:     794,
      windowHeight:    fullHeight,
      logging:         false,
      onclone: function(clonedDoc) {
        // 确保克隆的页面也展开
        const clonedPage   = clonedDoc.getElementById('a4Page');
        const clonedScroll = clonedDoc.getElementById('a4Scroll');
        if (clonedPage) {
          clonedPage.classList.add('screenshot-mode');
          clonedPage.style.maxHeight = 'none';
          clonedPage.style.overflow   = 'visible';
          clonedPage.style.height    = 'auto';
        }
        if (clonedScroll) {
          clonedScroll.style.overflowY = 'visible';
          clonedScroll.style.maxHeight = 'none';
          clonedScroll.style.height    = 'auto';
        }
      },
    });

    const link = document.createElement('a');
    link.download = (el.experimentName.value.trim() || '金工实习报告') + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();

  } catch (err) {
    alert('生成图片失败：' + err.message);
    console.error(err);
  } finally {
    // 移除截图模式，恢复原始样式
    el.a4Page.classList.remove('screenshot-mode');
    el.btnDownload.disabled    = false;
    el.btnDownload.textContent = '⬇ 保存为A4图片';
  }
}

// ========================
// 启动
// ========================
init();
