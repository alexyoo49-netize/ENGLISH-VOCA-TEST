const STORAGE_KEY = "private-vocab-test-state-v1";
const AUTH_KEY = "private-vocab-test-auth-v1";
const USERS_KEY = "private-vocab-test-users-v1";
const RECORDS_KEY = "private-vocab-test-records-v1";
const MIC_READY_KEY = "private-vocab-test-mic-ready-v1";
const ADMIN_ID = "fridaykkkk";
const ADMIN_PASSWORD = "436410KkK@";
const QUIZ_TIME_LIMIT = 3;

let quizTimerId = null;
let activeTimerQuizId = null;
let quizTimeLeft = QUIZ_TIME_LIMIT;
let microphoneStream = null;
let speechRecognition = null;
let speechRecognitionActive = false;
let speechRecognitionTargetId = null;
let shouldKeepSpeechRecognitionAlive = false;

const sampleCsv = `reluctant,꺼리는; 마음이 내키지 않는,꺼리는|마음이 내키지 않는|주저하는
accurate,정확한,정확한|틀림없는
abandon,버리다; 포기하다,버리다|포기하다
essential,필수적인,필수적인|꼭 필요한|중요한
improve,향상시키다; 나아지다,향상시키다|개선하다|나아지다
pronunciation,발음,발음
useful,유용한,유용한|쓸모 있는
library,도서관,도서관
compare,비교하다,비교하다
complete,완료하다; 완전한,완료하다|완전한`;

const TOEIC_WORDS = Array.isArray(window.TOEIC_VOCAB) && window.TOEIC_VOCAB.length >= 2000 ? window.TOEIC_VOCAB : parseCsv(sampleCsv);

const COURSE_CONFIG = {
  standard: {
    label: "일반 모드",
    wordsPerDay: 50,
    blockLabel: "20일 과정 2개 파트",
  },
  beginner: {
    label: "초보자 모드",
    wordsPerDay: 25,
    blockLabel: "천천히 80일 과정",
  },
};

function createInitialState() {
  const courseMode = "standard";
  const selectedDay = 1;
  return {
    courseMode,
    selectedDay,
    words: getCourseWords(courseMode, selectedDay),
    hardMode: false,
    view: "setup",
    pronunciationQueue: [],
    pronunciationDone: {},
    manualPassCount: 0,
    quizQueue: [],
    quizIndex: 0,
    quizCorrect: [],
    quizWrong: [],
    currentQuiz: null,
  };
}

let state = createInitialState();
let authState = loadAuth();
let micPermissionState = localStorage.getItem(MIC_READY_KEY) === "true" ? "granted" : "unknown";

const $ = (id) => document.getElementById(id);

function parseCsv(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const [word = "", meaning = "", accepted = ""] = line.split(",").map((part) => part.trim());
      return {
        id: `${word.toLowerCase()}-${index}`,
        word,
        meaning,
        accepted: accepted
          ? accepted.split("|").map((item) => normalize(item)).filter(Boolean)
          : [normalize(meaning)],
      };
    })
    .filter((item) => item.word && item.meaning);
}

function wordsToCsv(words) {
  return words.map((item) => `${item.word},${item.meaning},${item.accepted.join("|")}`).join("\n");
}

function getCourseWords(mode, day) {
  const config = COURSE_CONFIG[mode] || COURSE_CONFIG.standard;
  const start = (day - 1) * config.wordsPerDay;
  return TOEIC_WORDS.slice(start, start + config.wordsPerDay).map((item, index) => ({
    id: `${mode}-day-${day}-${index}`,
    word: item.word,
    meaning: item.meaning,
    accepted: item.accepted?.length ? item.accepted.map(normalize) : [normalize(item.meaning)],
  }));
}

function getTotalDays(mode) {
  const config = COURSE_CONFIG[mode] || COURSE_CONFIG.standard;
  return Math.ceil(TOEIC_WORDS.length / config.wordsPerDay);
}

function normalize(value) {
  return String(value)
    .toLowerCase()
    .replace(/[.,!?'"`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadAuth() {
  const saved = localStorage.getItem(AUTH_KEY);
  if (!saved) return null;
  try {
    return JSON.parse(saved);
  } catch {
    localStorage.removeItem(AUTH_KEY);
    return null;
  }
}

function saveAuth(nextAuth) {
  authState = nextAuth;
  if (nextAuth) localStorage.setItem(AUTH_KEY, JSON.stringify(nextAuth));
  else localStorage.removeItem(AUTH_KEY);
  renderAuth();
  render();
}

function loadUsers() {
  const saved = localStorage.getItem(USERS_KEY);
  if (!saved) return [];
  try {
    return JSON.parse(saved).map((user) => ({
      id: user.id,
      password: user.password,
      createdAt: user.createdAt || "",
      banned: Boolean(user.banned),
    }));
  } catch {
    localStorage.removeItem(USERS_KEY);
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function loadRecords() {
  const saved = localStorage.getItem(RECORDS_KEY);
  if (!saved) return [];
  try {
    return JSON.parse(saved);
  } catch {
    localStorage.removeItem(RECORDS_KEY);
    return [];
  }
}

function saveRecords(records) {
  localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
}

function load() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return;
  try {
    const parsed = JSON.parse(saved);
    const legacyState = !parsed.courseMode;
    state = { ...state, ...parsed };
    if (!state.courseMode) state.courseMode = "standard";
    if (!state.selectedDay) state.selectedDay = 1;
    if (!Number.isFinite(state.manualPassCount)) state.manualPassCount = 0;
    if (legacyState) state.words = getCourseWords(state.courseMode, state.selectedDay);
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function applyCourseSelection(mode = state.courseMode, day = state.selectedDay) {
  state.courseMode = mode;
  state.selectedDay = Number(day);
  state.words = getCourseWords(state.courseMode, state.selectedDay);
  state.pronunciationQueue = [];
  state.pronunciationDone = {};
  state.manualPassCount = 0;
  state.quizQueue = [];
  state.quizIndex = 0;
  state.quizCorrect = [];
  state.quizWrong = [];
  state.currentQuiz = null;
  setView("setup");
}

function speak(text, lang) {
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = lang === "en-US" ? 0.82 : 0.92;
  window.speechSynthesis.speak(utterance);
}

async function checkMicrophonePermission() {
  if (isMicrophoneStreamActive()) {
    micPermissionState = "granted";
    renderMicStatus();
    return micPermissionState;
  }

  if (!navigator.permissions?.query) {
    renderMicStatus();
    return micPermissionState;
  }

  try {
    const status = await navigator.permissions.query({ name: "microphone" });
    micPermissionState = status.state;
    status.onchange = () => {
      micPermissionState = status.state;
      if (status.state === "granted") localStorage.setItem(MIC_READY_KEY, "true");
      if (status.state === "denied") localStorage.removeItem(MIC_READY_KEY);
      renderMicStatus();
    };
  } catch {
    micPermissionState = localStorage.getItem(MIC_READY_KEY) === "true" ? "granted" : "unknown";
  }
  renderMicStatus();
  return micPermissionState;
}

async function prepareMicrophone() {
  if (isMicrophoneStreamActive()) {
    micPermissionState = "granted";
    localStorage.setItem(MIC_READY_KEY, "true");
    renderMicStatus();
    return true;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    micPermissionState = "unsupported";
    renderMicStatus();
    return false;
  }

  try {
    microphoneStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    micPermissionState = "granted";
    localStorage.setItem(MIC_READY_KEY, "true");
    renderMicStatus();
    return true;
  } catch {
    micPermissionState = "denied";
    localStorage.removeItem(MIC_READY_KEY);
    renderMicStatus();
    return false;
  }
}

async function prepareVoiceInput() {
  const ready = await prepareMicrophone();
  if (!ready) return false;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (Recognition) ensureSpeechRecognitionSession(Recognition);
  return true;
}

function isMicrophoneStreamActive() {
  return Boolean(microphoneStream?.getAudioTracks().some((track) => track.readyState === "live"));
}

function releaseMicrophone() {
  if (!microphoneStream) return;
  microphoneStream.getTracks().forEach((track) => track.stop());
  microphoneStream = null;
}

function stopSpeechRecognitionSession() {
  shouldKeepSpeechRecognitionAlive = false;
  speechRecognitionTargetId = null;
  if (!speechRecognition) return;
  try {
    speechRecognition.stop();
  } catch {
    // Already stopped.
  }
}

function renderMicStatus() {
  const statusText = $("micStatusText");
  if (!statusText) return;
  const messages = {
    granted: "허용됨. 이 페이지가 열려 있는 동안 다시 누를 필요가 없습니다.",
    denied: "차단됨. 브라우저 주소창/사이트 설정에서 마이크를 허용해야 합니다.",
    prompt: "처음 한 번만 허용을 누르면 됩니다.",
    unsupported: "이 브라우저에서는 마이크 권한 확인을 지원하지 않습니다.",
    unknown: "마이크 준비를 누르면 권한을 확인합니다.",
  };
  statusText.textContent = messages[micPermissionState] || messages.unknown;
}

function setView(view) {
  state.view = view;
  if (view !== "quiz") clearQuizTimer();
  if (view !== "pronunciation") stopSpeechRecognitionSession();
  document.querySelectorAll(".view").forEach((el) => el.classList.remove("active"));
  document.querySelectorAll(".step").forEach((el) => el.classList.toggle("active", el.dataset.view === view));
  $(`${view}View`).classList.add("active");
  save();
  render();
}

function currentPronunciationWord() {
  return state.pronunciationQueue[0] || null;
}

function startPronunciation(words = state.words) {
  state.pronunciationQueue = words.map((word) => word.id);
  state.pronunciationDone = {};
  state.manualPassCount = 0;
  state.quizQueue = [];
  state.quizIndex = 0;
  state.quizCorrect = [];
  state.quizWrong = [];
  setView("pronunciation");
}

function markPronunciation(passed, options = {}) {
  if (passed && options.manual && !canUseManualPass()) {
    $("recognitionText").textContent = "직접 통과는 일반 학생 기준 3번까지만 사용할 수 있습니다.";
    renderPronunciation(getPronunciationRate());
    return;
  }

  const id = state.pronunciationQueue.shift();
  if (!id) return;
  state.pronunciationDone[id] = passed;
  if (passed && options.manual && authState?.role !== "admin") state.manualPassCount += 1;
  if (!passed) state.pronunciationQueue.push(id);

  const passedCount = Object.values(state.pronunciationDone).filter(Boolean).length;
  const passRate = passedCount / state.words.length;
  if (passRate >= 0.95 || state.pronunciationQueue.length === 0) {
    buildQuiz();
    setView("quiz");
    playCurrentQuizSoon();
    return;
  }
  save();
  render();
}

function canUseManualPass() {
  return authState?.role === "admin" || (state.manualPassCount || 0) < 3;
}

function buildQuiz(words = state.words) {
  const questions = [];
  words.forEach((word) => {
    if (state.hardMode) {
      questions.push({ id: makeId(), type: "en-to-ko", wordId: word.id });
      questions.push({ id: makeId(), type: "ko-to-en", wordId: word.id });
    } else {
      questions.push({
        id: makeId(),
        type: Math.random() > 0.5 ? "en-to-ko" : "ko-to-en",
        wordId: word.id,
      });
    }
  });
  state.quizQueue = shuffle(questions);
  state.quizIndex = 0;
  state.quizCorrect = [];
  state.quizWrong = [];
  state.currentQuiz = state.quizQueue[0] || null;
}

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function getWord(id) {
  return state.words.find((word) => word.id === id);
}

function playCurrentQuizSoon() {
  setTimeout(playCurrentQuiz, 250);
}

function playCurrentQuiz() {
  const quiz = state.currentQuiz;
  if (!quiz) return;
  const word = getWord(quiz.wordId);
  if (quiz.type === "en-to-ko") speak(word.word, "en-US");
  else speak(word.meaning, "ko-KR");
}

function submitAnswer(answer) {
  submitQuizAnswer(answer, false);
}

function submitQuizAnswer(answer, timedOut) {
  const quiz = state.currentQuiz;
  if (!quiz) return;
  clearQuizTimer();
  const word = getWord(quiz.wordId);
  const normalized = normalize(answer);
  const isCorrect =
    !timedOut &&
    (quiz.type === "ko-to-en"
      ? normalized === normalize(word.word)
      : word.accepted.some((accepted) => accepted === normalized || normalized.includes(accepted)));

  const result = { ...quiz, answer, correct: isCorrect };
  if (isCorrect) state.quizCorrect.push(result);
  else state.quizWrong.push(result);

  $("quizFeedback").textContent = isCorrect
    ? "정답입니다."
    : timedOut
      ? `시간 초과. 정답: ${quiz.type === "ko-to-en" ? word.word : word.meaning}`
      : `오답입니다. 정답: ${quiz.type === "ko-to-en" ? word.word : word.meaning}`;

  state.quizIndex += 1;
  state.currentQuiz = state.quizQueue[state.quizIndex] || null;

  if (!state.currentQuiz) {
    saveTestRecord();
    setView("result");
    return;
  }

  save();
  render();
  $("answerInput").value = "";
  $("answerInput").focus();
  playCurrentQuizSoon();
}

function saveTestRecord() {
  if (!authState || authState.role !== "user") return;

  const pronunciationRate = getPronunciationRate();
  const quizRate = getQuizRate();
  const records = loadRecords();
  records.unshift({
    id: makeId(),
    userId: authState.id,
    completedAt: new Date().toISOString(),
    courseMode: state.courseMode,
    selectedDay: state.selectedDay,
    wordCount: state.words.length,
    pronunciationRate,
    quizRate,
    passed: pronunciationRate >= 95 && quizRate >= 90,
  });
  saveRecords(records.slice(0, 500));
}

function clearQuizTimer() {
  if (quizTimerId) clearInterval(quizTimerId);
  quizTimerId = null;
  activeTimerQuizId = null;
}

function startQuizTimer() {
  const quiz = state.currentQuiz;
  if (!quiz || state.view !== "quiz" || !authState) return;
  if (activeTimerQuizId === quiz.id) return;

  clearQuizTimer();
  activeTimerQuizId = quiz.id;
  quizTimeLeft = QUIZ_TIME_LIMIT;
  updateQuizTimer();
  quizTimerId = setInterval(() => {
    quizTimeLeft -= 1;
    updateQuizTimer();
    if (quizTimeLeft <= 0) {
      submitQuizAnswer("시간 초과", true);
    }
  }, 1000);
}

function updateQuizTimer() {
  const timer = $("quizTimer");
  if (timer) timer.textContent = Math.max(0, quizTimeLeft);
}

function retryQuizWrong() {
  const words = [...new Set(state.quizWrong.map((item) => item.wordId))].map(getWord).filter(Boolean);
  if (!words.length) return;
  buildQuiz(words);
  setView("quiz");
  playCurrentQuizSoon();
}

function retryPronunciationWrong() {
  const words = state.words.filter((word) => state.pronunciationDone[word.id] === false);
  if (!words.length) return;
  state.pronunciationQueue = words.map((word) => word.id);
  words.forEach((word) => {
    delete state.pronunciationDone[word.id];
  });
  setView("pronunciation");
}

async function trySpeechRecognition() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const currentId = currentPronunciationWord();
  if (!Recognition || !currentId) {
    $("recognitionText").textContent = "이 브라우저에서는 자동 음성 인식이 어려워요. 직접 통과 또는 다시 연습을 눌러 진행하세요.";
    return;
  }

  if (!isMicrophoneStreamActive()) {
    const ready = await prepareVoiceInput();
    if (!ready) {
      $("recognitionText").textContent = "마이크 권한이 필요합니다. 허용을 누른 뒤 다시 시도하세요.";
      return;
    }
  }

  speechRecognitionTargetId = currentId;
  $("recognitionText").textContent = "듣는 중입니다. 단어를 말하세요.";
  ensureSpeechRecognitionSession(Recognition);
}

function ensureSpeechRecognitionSession(Recognition) {
  if (!speechRecognition) {
    speechRecognition = new Recognition();
    speechRecognition.lang = "en-US";
    speechRecognition.interimResults = false;
    speechRecognition.maxAlternatives = 3;
    speechRecognition.continuous = true;

    speechRecognition.onstart = () => {
      speechRecognitionActive = true;
    };

    speechRecognition.onresult = (event) => {
      const currentId = speechRecognitionTargetId;
      const word = getWord(currentId);
      if (!word) return;
      const latestResult = event.results[event.results.length - 1];
      const transcript = Array.from(latestResult)
      .map((item) => item.transcript)
      .join(" / ");
      const passed = normalize(transcript).split(" / ").some((item) => item === normalize(word.word));
      $("recognitionText").textContent = `인식 결과: ${transcript}`;
      speechRecognitionTargetId = null;
      markPronunciation(passed);
    };

    speechRecognition.onerror = (event) => {
      if (event.error === "no-speech") {
        $("recognitionText").textContent = "소리가 잘 들리지 않았어요. 다시 말하고 확인을 눌러주세요.";
        return;
      }
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        micPermissionState = "denied";
        renderMicStatus();
        $("recognitionText").textContent = "음성 인식 권한이 차단되어 있어요. 브라우저 사이트 설정에서 마이크를 허용해주세요.";
        return;
      }
      $("recognitionText").textContent = "음성 인식이 잠시 멈췄어요. 다시 말하고 확인을 눌러주세요.";
    };

    speechRecognition.onend = () => {
      speechRecognitionActive = false;
      if (shouldKeepSpeechRecognitionAlive && state.view === "pronunciation" && authState) {
        setTimeout(() => {
          if (!speechRecognitionActive && shouldKeepSpeechRecognitionAlive) {
            try {
              speechRecognition.start();
            } catch {
              // Browser may still be finishing the previous session.
            }
          }
        }, 350);
      }
    };
  }

  shouldKeepSpeechRecognitionAlive = true;
  if (!speechRecognitionActive) {
    try {
      speechRecognition.start();
    } catch {
      // Start can throw if the browser still considers the session active.
    }
  }
}

function render() {
  const pronunciationRate = getPronunciationRate();
  const quizRate = getQuizRate();

  $("stageLabel").textContent = stageName(state.view);
  $("wordCount").textContent = state.words.length;
  $("pronunciationRate").textContent = `${pronunciationRate}%`;
  $("quizRate").textContent = quizRate === null ? "-" : `${quizRate}%`;
  $("previewCount").textContent = `${state.words.length}개`;
  $("hardModeToggle").checked = state.hardMode;
  $("openEditorBtn").classList.toggle("hidden", authState?.role !== "admin");
  renderCoursePicker();

  $("wordPreview").innerHTML = state.words
    .map((word) => `<div class="word-card"><strong>${escapeHtml(word.word)}</strong><span>${escapeHtml(word.meaning)}</span></div>`)
    .join("");

  renderPronunciation(pronunciationRate);
  renderQuiz(quizRate);
  renderResult(pronunciationRate, quizRate);
  renderAdminDashboard();
  renderMicStatus();
}

function getPronunciationRate() {
  const passedCount = Object.values(state.pronunciationDone).filter(Boolean).length;
  return state.words.length ? Math.round((passedCount / state.words.length) * 100) : 0;
}

function getQuizRate() {
  const quizTotal = state.quizQueue.length || state.quizCorrect.length + state.quizWrong.length;
  return quizTotal ? Math.round((state.quizCorrect.length / quizTotal) * 100) : null;
}

function renderCoursePicker() {
  const modeSelect = $("courseModeSelect");
  const daySelect = $("daySelect");
  if (!modeSelect || !daySelect) return;

  const pickerMode = COURSE_CONFIG[state.courseMode] ? state.courseMode : "standard";
  if (modeSelect.value !== pickerMode) modeSelect.value = pickerMode;

  const totalDays = getTotalDays(pickerMode);
  const currentOptions = Array.from(daySelect.options).map((option) => option.value).join(",");
  const nextOptions = Array.from({ length: totalDays }, (_, index) => String(index + 1)).join(",");
  if (currentOptions !== nextOptions) {
    daySelect.innerHTML = Array.from({ length: totalDays }, (_, index) => {
      const day = index + 1;
      const part = pickerMode === "standard" ? ` · Part ${day <= 20 ? 1 : 2}` : "";
      return `<option value="${day}">${day}일차${part}</option>`;
    }).join("");
  }
  daySelect.value = String(Math.min(state.selectedDay, totalDays));

  if (!COURSE_CONFIG[state.courseMode]) {
    $("courseSummary").textContent = `직접 편집한 단어 세트 ${state.words.length}개를 사용 중입니다.`;
    return;
  }

  const config = COURSE_CONFIG[state.courseMode];
  const start = (state.selectedDay - 1) * config.wordsPerDay + 1;
  const end = Math.min(state.selectedDay * config.wordsPerDay, TOEIC_WORDS.length);
  $("courseSummary").textContent = `${config.label}: ${state.selectedDay}일차, ${start}-${end}번 단어 ${end - start + 1}개 · ${config.blockLabel}`;
}

function renderPronunciation(pronunciationRate) {
  const id = currentPronunciationWord();
  const word = getWord(id);
  const finished = Object.keys(state.pronunciationDone).length;
  $("pronunciationProgress").textContent = `${Math.min(finished + 1, state.words.length)} / ${state.words.length}`;
  $("pronunciationBar").style.width = `${pronunciationRate}%`;
  $("pronunciationWord").textContent = word?.word || "완료";
  $("pronunciationMeaning").textContent = word?.meaning || "발음 단계가 끝났습니다.";
  const remainingManualPasses = Math.max(0, 3 - (state.manualPassCount || 0));
  const isAdmin = authState?.role === "admin";
  $("markPassBtn").disabled = !isAdmin && remainingManualPasses <= 0;
  $("markPassBtn").textContent = isAdmin ? "직접 통과" : `직접 통과 (${remainingManualPasses}/3)`;
  $("manualPassNotice").textContent = isAdmin
    ? "관리자 계정은 직접 통과 제한이 없습니다."
    : "유의사항: 직접 통과는 마이크, 브라우저, 기기 오류로 정상 발음 확인이 어려운 경우에만 사용할 수 있습니다. 일반 학생은 세트당 최대 3번까지 가능합니다.";
  $("failedPronunciationList").innerHTML =
    state.words
      .filter((item) => state.pronunciationDone[item.id] === false)
      .map((item) => `<div class="mini-card"><strong>${escapeHtml(item.word)}</strong><span>${escapeHtml(item.meaning)}</span></div>`)
      .join("") || `<div class="mini-card"><span>아직 없습니다.</span></div>`;
}

function renderQuiz(quizRate) {
  const quiz = state.currentQuiz;
  const word = quiz ? getWord(quiz.wordId) : null;
  const progress = state.quizQueue.length ? state.quizIndex + 1 : 0;
  $("quizProgress").textContent = `${Math.min(progress, state.quizQueue.length)} / ${state.quizQueue.length}`;
  $("quizBar").style.width = state.quizQueue.length ? `${(state.quizIndex / state.quizQueue.length) * 100}%` : "0%";
  $("quizType").textContent = quiz?.type === "ko-to-en" ? "한국어 음성 듣고 영어 스펠링 입력" : "영어 음성 듣고 한국어 뜻 입력";
  $("quizPrompt").textContent = quiz ? "소리를 듣고 답을 입력하세요" : "퀴즈가 준비되지 않았습니다";
  updateQuizTimer();
  $("wrongQuizList").innerHTML =
    state.quizWrong
      .map((item) => {
        const wrongWord = getWord(item.wordId);
        return `<div class="mini-card"><strong>${escapeHtml(wrongWord.word)}</strong><span>입력: ${escapeHtml(item.answer || "-")}</span></div>`;
      })
      .join("") || `<div class="mini-card"><span>아직 없습니다.</span></div>`;
  if (quizRate !== null) $("quizBar").style.width = `${Math.min(100, (state.quizIndex / state.quizQueue.length) * 100)}%`;
  startQuizTimer();
}

function renderResult(pronunciationRate, quizRate) {
  const quizPassed = quizRate !== null && quizRate >= 90;
  const pronunciationPassed = pronunciationRate >= 95;
  $("resultTitle").textContent =
    pronunciationPassed && quizPassed ? "시험 완료" : quizRate === null ? "아직 시험 전입니다" : "재시험이 필요합니다";
  $("resultSummary").textContent =
    quizRate === null
      ? "발음 시험을 시작하면 결과가 여기에 표시됩니다."
      : `발음 통과율은 ${pronunciationRate}%이고, 듣기 퀴즈 점수는 ${quizRate}%입니다. 기준은 발음 95%, 퀴즈 90%입니다.`;
}

function renderAdminDashboard() {
  const panel = $("adminDashboard");
  if (!panel) return;
  const isAdmin = authState?.role === "admin";
  panel.classList.toggle("hidden", !isAdmin);
  if (!isAdmin) return;

  const users = loadUsers();
  const records = loadRecords();
  $("adminUserCount").textContent = `${users.length}명`;
  $("adminRecordCount").textContent = `${records.length}건`;
  $("adminPassCount").textContent = `${records.filter((record) => record.passed).length}건`;

  $("adminUserList").innerHTML =
    users
      .map((user) => {
        const userRecords = records.filter((record) => record.userId === user.id);
        const latest = userRecords[0];
        const joined = user.createdAt ? formatDate(user.createdAt) : "가입일 기록 없음";
        const latestText = latest
          ? `최근 시험 ${formatDate(latest.completedAt)} · ${latest.passed ? "통과" : "미통과"}`
          : "시험 기록 없음";
        return `<div class="admin-row ${user.banned ? "banned" : ""}">
          <div>
            <strong>${escapeHtml(user.id)}${user.banned ? " · 밴됨" : ""}</strong>
            <span>${joined} · ${latestText}</span>
          </div>
          <button class="ghost danger" data-user-action="${user.banned ? "unban" : "ban"}" data-user-id="${escapeHtml(user.id)}">
            ${user.banned ? "밴 해제" : "밴"}
          </button>
        </div>`;
      })
      .join("") || `<div class="mini-card"><span>가입한 학생이 없습니다.</span></div>`;

  $("adminRecordList").innerHTML =
    records
      .map((record) => {
        const course = COURSE_CONFIG[record.courseMode]?.label || "직접 세트";
        return `<div class="admin-row ${record.passed ? "passed" : "failed"}">
          <div>
            <strong>${escapeHtml(record.userId)} · ${record.passed ? "통과" : "미통과"}</strong>
            <span>${formatDate(record.completedAt)} · ${course} ${record.selectedDay || "-"}일차 · 발음 ${record.pronunciationRate}% · 퀴즈 ${record.quizRate}%</span>
          </div>
        </div>`;
      })
      .join("") || `<div class="mini-card"><span>아직 시험 기록이 없습니다.</span></div>`;
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function stageName(view) {
  return { setup: "준비", pronunciation: "발음", quiz: "듣기", result: "결과" }[view];
}

function makeId() {
  return window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setAuthTab(tab) {
  ["login", "signup", "admin"].forEach((name) => {
    $(`${name}TabBtn`).classList.toggle("active", name === tab);
    $(`${name}Form`).classList.toggle("active", name === tab);
  });
  $("authMessage").textContent = "";
}

function renderAuth() {
  const isLoggedIn = Boolean(authState);
  $("authScreen").classList.toggle("hidden", isLoggedIn);
  $("appRoot").classList.toggle("hidden", !isLoggedIn);
  if (!isLoggedIn) return;

  $("userBadge").textContent =
    authState.role === "admin" ? `관리자 모드 · ${authState.id}` : `학습자 · ${authState.id}`;
  $("openEditorBtn").classList.toggle("hidden", authState.role !== "admin");
}

function handleSignup(event) {
  event.preventDefault();
  const id = $("signupId").value.trim();
  const password = $("signupPassword").value;
  if (!id || !password) {
    $("authMessage").textContent = "아이디와 비밀번호를 입력하세요.";
    return;
  }
  if (id === ADMIN_ID) {
    $("authMessage").textContent = "이 아이디는 관리자 전용입니다.";
    return;
  }

  const users = loadUsers();
  if (users.some((user) => user.id === id)) {
    $("authMessage").textContent = "이미 가입된 아이디입니다.";
    return;
  }

  users.push({ id, password, createdAt: new Date().toISOString(), banned: false });
  saveUsers(users);
  saveAuth({ id, role: "user" });
}

function handleLogin(event) {
  event.preventDefault();
  const id = $("loginId").value.trim();
  const password = $("loginPassword").value;
  const user = loadUsers().find((item) => item.id === id && item.password === password);
  if (!user) {
    $("authMessage").textContent = "아이디 또는 비밀번호가 맞지 않습니다.";
    return;
  }
  if (user.banned) {
    $("authMessage").textContent = "관리자에 의해 이용이 제한된 계정입니다.";
    return;
  }
  saveAuth({ id, role: "user" });
}

function handleAdminLogin(event) {
  event.preventDefault();
  const id = $("adminId").value.trim();
  const password = $("adminPassword").value;
  if (id !== ADMIN_ID || password !== ADMIN_PASSWORD) {
    $("authMessage").textContent = "관리자 정보가 맞지 않습니다.";
    return;
  }
  saveAuth({ id, role: "admin" });
}

function bindEvents() {
  $("loginTabBtn").addEventListener("click", () => setAuthTab("login"));
  $("signupTabBtn").addEventListener("click", () => setAuthTab("signup"));
  $("adminTabBtn").addEventListener("click", () => setAuthTab("admin"));
  $("loginForm").addEventListener("submit", handleLogin);
  $("signupForm").addEventListener("submit", handleSignup);
  $("adminForm").addEventListener("submit", handleAdminLogin);
  $("logoutBtn").addEventListener("click", () => {
    clearQuizTimer();
    stopSpeechRecognitionSession();
    releaseMicrophone();
    saveAuth(null);
  });
  $("adminUserList").addEventListener("click", (event) => {
    const button = event.target.closest("[data-user-action]");
    if (!button) return;
    const action = button.dataset.userAction;
    const userId = button.dataset.userId;
    const users = loadUsers().map((user) => (user.id === userId ? { ...user, banned: action === "ban" } : user));
    saveUsers(users);
    renderAdminDashboard();
  });
  document.querySelectorAll(".step").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
  $("openEditorBtn").addEventListener("click", () => {
    $("wordEditor").value = wordsToCsv(state.words);
    $("editorDialog").showModal();
  });
  $("loadSampleBtn").addEventListener("click", () => {
    $("wordEditor").value = sampleCsv;
  });
  $("saveWordsBtn").addEventListener("click", () => {
    const words = parseCsv($("wordEditor").value);
    if (!words.length) return;
    state.words = words;
    state.courseMode = "custom";
    state.selectedDay = 1;
    state.pronunciationQueue = [];
    state.pronunciationDone = {};
    state.quizQueue = [];
    state.quizCorrect = [];
    state.quizWrong = [];
    $("editorDialog").close();
    save();
    render();
  });
  $("hardModeToggle").addEventListener("change", (event) => {
    state.hardMode = event.target.checked;
    save();
  });
  $("courseModeSelect").addEventListener("change", (event) => {
    state.courseMode = event.target.value;
    state.selectedDay = 1;
    renderCoursePicker();
  });
  $("daySelect").addEventListener("change", (event) => {
    state.selectedDay = Number(event.target.value);
    renderCoursePicker();
  });
  $("applyDayBtn").addEventListener("click", () => {
    applyCourseSelection($("courseModeSelect").value, $("daySelect").value);
  });
  $("prepareMicBtn").addEventListener("click", prepareVoiceInput);
  $("prepareMicPracticeBtn").addEventListener("click", prepareVoiceInput);
  $("startPronunciationBtn").addEventListener("click", () => startPronunciation());
  $("speakWordBtn").addEventListener("click", () => {
    const word = getWord(currentPronunciationWord());
    if (word) speak(word.word, "en-US");
  });
  $("recordBtn").addEventListener("click", trySpeechRecognition);
  $("markPassBtn").addEventListener("click", () => markPronunciation(true, { manual: true }));
  $("markFailBtn").addEventListener("click", () => markPronunciation(false));
  $("playQuizAudioBtn").addEventListener("click", playCurrentQuiz);
  $("quizForm").addEventListener("submit", (event) => {
    event.preventDefault();
    if (state.currentQuiz) submitAnswer($("answerInput").value);
  });
  $("retryPronunciationBtn").addEventListener("click", retryPronunciationWrong);
  $("retryQuizBtn").addEventListener("click", retryQuizWrong);
  $("restartAllBtn").addEventListener("click", () => startPronunciation());
  $("resetBtn").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    state = createInitialState();
    setView("setup");
  });
}

load();
bindEvents();
renderAuth();
checkMicrophonePermission();
setView(state.view || "setup");
