let users = JSON.parse(localStorage.getItem("users") || "[]");
let currentUser = null;
let shuffledQuestions = [], currentIndex = 0, score = 0;
let timer, timeLeft, selectedTime = 15;
let userAnswers = [];

// ===== Registration/Login =====
function registerUser(){
  const user = {
    name: document.getElementById("regName").value,
    dob: document.getElementById("regDob").value,
    gender: document.getElementById("regGender").value,
    state: document.getElementById("regState").value,
    phone: document.getElementById("regPhone").value,
    email: document.getElementById("regEmail").value,
    pass: document.getElementById("regPass").value
  };
  if(!user.name || !user.email || !user.pass){ alert("Fill all required fields!"); return; }
  users.push(user);
  localStorage.setItem("users", JSON.stringify(users));
  alert("Registration successful! Please login.");
  showLogin();
}

function loginUser(){
  let email = document.getElementById("loginEmail").value;
  let pass = document.getElementById("loginPass").value;
  let found = users.find(u=>u.email===email && u.pass===pass);
  if(found){
    currentUser = found;
    document.getElementById("login-box").style.display="none";
    document.getElementById("landing-page").style.display="none";
    document.getElementById("settings-box").style.display="block";
  } else alert("Invalid login credentials!");
}

function showLogin(){ document.getElementById("register-box").style.display="none"; document.getElementById("landing-page").style.display="none"; document.getElementById("login-box").style.display="block"; }
function showRegister(){ document.getElementById("login-box").style.display="none"; document.getElementById("landing-page").style.display="none"; document.getElementById("register-box").style.display="block"; }

// ===== Quiz =====
async function startQuiz() {
  selectedTime = parseInt(document.getElementById("timeSetting").value);
  const res = await fetch(`https://opentdb.com/api.php?amount=10&type=multiple`);
  const data = await res.json();
  shuffledQuestions = data.results.map(q=>{
    const opts=[...q.incorrect_answers,q.correct_answer];
    return { q: decodeHTML(q.question), options: shuffle(opts.map(o=>decodeHTML(o))), answer: decodeHTML(q.correct_answer) };
  });
  document.getElementById("settings-box").style.display="none";
  document.getElementById("quiz-box").style.display="block";
  currentIndex = 0; score = 0; userAnswers = [];
  showQuestion();
}

function showQuestion(){
  if(currentIndex>=shuffledQuestions.length){ endQuiz(); return; }
  const qObj = shuffledQuestions[currentIndex];
  document.getElementById("question").innerText = qObj.q;
  document.getElementById("options").innerHTML = qObj.options.map(opt=> `<button class="option-btn" onclick="checkAnswer(this,'${qObj.answer}')">${opt}</button>`).join('');
  document.getElementById("progress-bar").style.width = ((currentIndex)/shuffledQuestions.length)*100 + "%";
  resetTimer();
}

function checkAnswer(btn, correct){
  clearInterval(timer);
  let isCorrect = btn.innerText === correct;
  if(isCorrect){ btn.classList.add("correct"); score+=10; }
  else{ btn.classList.add("wrong"); }
  userAnswers.push({q:shuffledQuestions[currentIndex].q, chosen:btn.innerText, correct});
  document.getElementById("score-display").innerText = "Score: "+score;
  Array.from(document.getElementsByClassName("option-btn")).forEach(b=>b.disabled=true);
}

function nextQuestion(){
  currentIndex++;
  showQuestion();
}

function resetTimer(){
  clearInterval(timer); timeLeft=selectedTime; document.getElementById("timer").innerText=`⏳ ${timeLeft}s`; document.getElementById("timer-bar").style.width="100%"; document.getElementById("timer-bar").style.background="#4caf50";
  timer = setInterval(()=>{
    timeLeft--;
    document.getElementById("timer").innerText=`⏳ ${timeLeft}s`;
    document.getElementById("timer-bar").style.width=(timeLeft/selectedTime*100)+"%";
    if(timeLeft<=5) document.getElementById("timer-bar").style.background="#f44336";
    if(timeLeft<=0){ clearInterval(timer); autoShowAnswer(); }
  },1000);
}

function autoShowAnswer(){
  const correct = shuffledQuestions[currentIndex].answer;
  Array.from(document.getElementsByClassName("option-btn")).forEach(b=>{ if(b.innerText===correct) b.classList.add("correct"); b.disabled=true; });
  userAnswers.push({q:shuffledQuestions[currentIndex].q, chosen:"No Answer", correct});
}

function endQuiz(){
  document.getElementById("quiz-box").style.display="none";
  document.getElementById("result-box").style.display="block";
  document.getElementById("result-box").innerHTML=`
    <h2>Quiz Completed 🏆</h2>
    <p>Score: ${score}</p>
    <p>${score>=60?"🎉 You Passed!":"❌ You Failed!"}</p>
    <button class="btn" onclick="downloadPDF()">⬇ Download PDF</button>
    <button class="btn" onclick="downloadExcel()">⬇ Download Excel</button>
    <button class="btn" onclick="retryQuiz()">Retry Quiz</button>
    ${score>=60?'<button class="btn" onclick="showCertificate()">🎖 Get Certificate</button>':""}
  `;
}

// ===== Retry =====
function retryQuiz(){ document.getElementById("result-box").style.display="none"; startQuiz(); }

// ===== Certificate =====
function showCertificate(){
  document.getElementById("result-box").style.display="none";
  document.getElementById("certificate-box").style.display="block";
  document.getElementById("cert-name").innerText = currentUser.name;
}
function downloadCertificate(){
  const cert = document.getElementById("certificate-content");
  const opt={margin:0.5, filename:`${currentUser.name}_certificate.pdf`, html2canvas:{scale:2}, jsPDF:{unit:'in',format:'a4',orientation:'landscape'}};
  html2pdf().set(opt).from(cert).save();
}

// ===== Download PDF & Excel =====
function downloadPDF(){ html2pdf().from(document.getElementById("result-box")).save(); }
function downloadExcel(){
  let ws_data=[["Question","Your Answer","Correct Answer"]];
  userAnswers.forEach((ans,i)=> ws_data.push([`Q${i+1}: ${ans.q}`, ans.chosen, ans.correct]));
  let wb=XLSX.utils.book_new(); let ws=XLSX.utils.aoa_to_sheet(ws_data); XLSX.utils.book_append_sheet(wb, ws, "Results");
  XLSX.writeFile(wb, `${currentUser.name}_quiz.xlsx`);
}

// ===== Helpers =====
function shuffle(array){ return array.sort(()=>Math.random()-0.5); }
function decodeHTML(str){ let txt=document.createElement("textarea"); txt.innerHTML=str; return txt.value; }
