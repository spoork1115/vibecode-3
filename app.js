// ==========================================
// 직장인 MBTI 심리검사 App Logic
// ==========================================

// 애플리케이션 상태 변수
let db = null;
let selectedQuestions = [];
let currentQuestionIndex = 0;
let scores = {
  E: 0, I: 0,
  S: 0, N: 0,
  T: 0, F: 0,
  J: 0, P: 0
};

// DOM Elements
const startScreen = document.getElementById('start-screen');
const quizScreen = document.getElementById('quiz-screen');
const resultScreen = document.getElementById('result-screen');

const startBtn = document.getElementById('start-btn');
const optionABtn = document.getElementById('option-a-btn');
const optionBBtn = document.getElementById('option-b-btn');
const restartBtn = document.getElementById('restart-btn');
const shareBtn = document.getElementById('share-btn');

const questionCounter = document.getElementById('question-counter');
const progressPercentage = document.getElementById('progress-percentage');
const progressBarFill = document.getElementById('progress-bar-fill');
const questionText = document.getElementById('question-text');
const optionAText = document.getElementById('option-a-text');
const optionBText = document.getElementById('option-b-text');

const resultMbti = document.getElementById('result-mbti');
const resultTitle = document.getElementById('result-title');
const resultDescription = document.getElementById('result-description');
const productName = document.getElementById('product-name');
const productReason = document.getElementById('product-reason');

// 1. 초기 데이터 로드
async function initApp() {
  try {
    const response = await fetch('mbti_data.json');
    if (!response.ok) {
      throw new Error('데이터 로드 실패');
    }
    db = await response.json();
    
    // 버튼 이벤트 리스너 등록
    startBtn.addEventListener('click', startQuiz);
    optionABtn.addEventListener('click', () => handleAnswer('A'));
    optionBBtn.addEventListener('click', () => handleAnswer('B'));
    restartBtn.addEventListener('click', resetQuiz);
    shareBtn.addEventListener('click', copyToClipboard);
  } catch (error) {
    console.error('애플리케이션 초기화 에러:', error);
    alert('심리검사 데이터를 불러오는데 실패했습니다. 페이지를 새로고침 해주세요.');
  }
}

// 2. 퀴즈 시작 및 질문 추출
function startQuiz() {
  resetState();
  extractQuestions();
  showScreen(startScreen, quizScreen);
  displayQuestion();
}

// 4개 차원(EI, SN, TF, JP)에서 균형 잡힌 랜덤 10문항 추출
function extractQuestions() {
  const dimensions = ['EI', 'SN', 'TF', 'JP'];
  const questionsByDim = { EI: [], SN: [], TF: [], JP: [] };
  
  // 차원별로 질문 분류
  db.questions.forEach(q => {
    if (questionsByDim[q.dimension]) {
      questionsByDim[q.dimension].push(q);
    }
  });

  selectedQuestions = [];

  // 1단계: 각 차원당 2개씩 무작위 추출 (총 8개)
  dimensions.forEach(dim => {
    const list = questionsByDim[dim];
    const picked = getRandomSubarray(list, 2);
    selectedQuestions.push(...picked);
  });

  // 2단계: 랜덤으로 2개 차원을 선택하여 각 차원에서 1개씩 추가 추출 (총 10개)
  const extraDims = getRandomSubarray(dimensions, 2);
  extraDims.forEach(dim => {
    const list = questionsByDim[dim];
    // 이미 뽑힌 질문 제외하고 추출
    const remaining = list.filter(q => !selectedQuestions.some(sq => sq.id === q.id));
    const picked = getRandomSubarray(remaining, 1);
    selectedQuestions.push(...picked);
  });

  // 추출된 10문항 무작위 셔플
  shuffleArray(selectedQuestions);
}

// 3. 질문 렌더링
function displayQuestion() {
  const currentQ = selectedQuestions[currentQuestionIndex];
  
  // 진행률 업데이트
  const progressNum = currentQuestionIndex + 1;
  const percent = Math.round((progressNum / 10) * 100);
  
  questionCounter.textContent = `질문 ${progressNum} / 10`;
  progressPercentage.textContent = `${percent}%`;
  progressBarFill.style.width = `${percent}%`;

  // 질문 텍스트 업데이트
  questionText.textContent = currentQ.question;
  optionAText.textContent = currentQ.optionA.text;
  optionBText.textContent = currentQ.optionB.text;
}

// 4. 답변 처리
function handleAnswer(option) {
  const currentQ = selectedQuestions[currentQuestionIndex];
  const chosenOption = option === 'A' ? currentQ.optionA : currentQ.optionB;
  
  // 스코어 누적
  const type = chosenOption.type;
  if (scores.hasOwnProperty(type)) {
    scores[type]++;
  }

  // 다음 질문 이동 또는 결과 보기
  if (currentQuestionIndex < 9) {
    currentQuestionIndex++;
    // 페이드 효과를 가미한 부드러운 질문 갱신
    quizScreen.querySelector('.quiz-card').style.opacity = '0.5';
    setTimeout(() => {
      displayQuestion();
      quizScreen.querySelector('.quiz-card').style.opacity = '1';
    }, 150);
  } else {
    calculateAndShowResult();
  }
}

// 5. MBTI 계산 및 결과 출력
function calculateAndShowResult() {
  // 각 성향별 비교 연산 (동률 시 E, S, T, J 우선)
  const mbti = [
    scores.E >= scores.I ? 'E' : 'I',
    scores.S >= scores.N ? 'S' : 'N',
    scores.T >= scores.F ? 'T' : 'F',
    scores.J >= scores.P ? 'J' : 'P'
  ].join('');

  const resultData = db.results[mbti];

  if (!resultData) {
    console.error('일치하는 MBTI 결과 데이터가 없습니다:', mbti);
    alert('결과를 도출하는 중 에러가 발생했습니다.');
    resetQuiz();
    return;
  }

  // 결과 화면 데이터 대입
  resultMbti.textContent = resultData.mbti;
  resultTitle.textContent = resultData.title;
  resultDescription.textContent = resultData.description;
  productName.textContent = resultData.product.name;
  productReason.textContent = resultData.product.reason;

  showScreen(quizScreen, resultScreen);
}

// 6. 상태 초기화 및 화면 리셋
function resetQuiz() {
  resetState();
  showScreen(resultScreen, startScreen);
}

function resetState() {
  currentQuestionIndex = 0;
  selectedQuestions = [];
  scores = {
    E: 0, I: 0,
    S: 0, N: 0,
    T: 0, F: 0,
    J: 0, P: 0
  };
}

// 7. 화면 전환 애니메이션 헬퍼
function showScreen(fromScreen, toScreen) {
  fromScreen.classList.add('fade-out');
  
  setTimeout(() => {
    fromScreen.classList.remove('active', 'fade-out');
    toScreen.classList.add('active', 'fade-in');
    
    // 다음 화면 렌더링 후 클래스 정리
    setTimeout(() => {
      toScreen.classList.remove('fade-in');
    }, 300);
  }, 200);
}

// 8. 클립보드 결과 공유 기능
function copyToClipboard() {
  const mbtiStr = resultMbti.textContent;
  const titleStr = resultTitle.textContent;
  const shareText = `[직장인 부캐 도감] 나의 MBTI 부캐 결과는?\n\n💡 유형: ${mbtiStr}\n💼 별명: ${titleStr}\n\n나에게 딱 맞는 회사 생활 필수 구원템까지 확인해 보세요!\n지금 테스트하러 가기 👉 ${window.location.href}`;
  
  navigator.clipboard.writeText(shareText).then(() => {
    alert('결과가 클립보드에 복사되었습니다! 동료들에게 공유해 보세요.');
  }).catch(err => {
    console.error('복사 실패:', err);
    alert('클립보드 복사에 실패했습니다. 수동으로 주소를 복사해 주세요.');
  });
}

// ==========================================
// 배열 처리를 위한 헬퍼 함수
// ==========================================

// 무작위 서브배열 추출
function getRandomSubarray(arr, size) {
  let shuffled = arr.slice(0);
  let i = arr.length;
  let temp;
  let index;
  while (i--) {
    index = Math.floor((i + 1) * Math.random());
    temp = shuffled[index];
    shuffled[index] = shuffled[i];
    shuffled[i] = temp;
  }
  return shuffled.slice(0, size);
}

// 피셔-예이츠 셔플 알고리즘
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

// 앱 실행
document.addEventListener('DOMContentLoaded', initApp);
