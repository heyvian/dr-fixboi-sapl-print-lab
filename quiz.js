"use strict";

(() => {
  const byId = id => document.getElementById(id);
  const {quiz} = PrintLessons;

  let questionIndex = -1;
  let selection = -1;
  let score = 0;
  let checked = false;
  const quizContent = byId("quiz-content");

  function showQuiz(focus = false) {
    const question = quiz[questionIndex];
    if (questionIndex < 0) {
      quizContent.innerHTML = '<p>Review file types, printer media, layer height, and what to do when a print lifts.</p><button class="button lime" type="button" data-action="start">Start quiz</button>';
    } else if (!question) {
      const result = score === quiz.length ? "You’ve got the basics. Check the machine guide when you’re at the printer." : "Revisit any topic that felt tricky, then try the quiz again.";
      quizContent.innerHTML = `<h3 tabindex="-1">You got ${score} of ${quiz.length} right</h3><p>${result}</p><button class="button lime" type="button" data-action="start">Try again</button>`;
    } else {
      quizContent.innerHTML = `
        <p class="quiz-progress">QUESTION ${questionIndex + 1} OF ${quiz.length}</p>
        <h3 tabindex="-1">${question.prompt}</h3>
        ${question.image ? `<img class="quiz-picture" src="${question.image}" alt="${question.alt}">` : ""}
        <div class="answers" role="group" aria-label="Choose an answer">
          ${question.choices.map((answer, index) => `<button class="answer" type="button" data-choice="${index}" aria-pressed="false">${answer}</button>`).join("")}
        </div>
        <p class="note" id="quiz-feedback" role="status" hidden></p>
        <button class="button lime" type="button" data-action="check" disabled>Check answer</button>`;
    }
    if (focus) quizContent.querySelector("h3")?.focus();
  }

  quizContent.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const question = quiz[questionIndex];
    const choices = quizContent.querySelectorAll("[data-choice]");
    if (button.dataset.choice !== undefined && !checked) {
      selection = Number(button.dataset.choice);
      choices.forEach(choice => choice.setAttribute("aria-pressed",String(choice === button)));
      quizContent.querySelector("[data-action=check]").disabled = false;
      return;
    }

    if (button.dataset.action === "check" && selection >= 0 && !checked) {
      checked = true;
      const correct = selection === question.answer;
      if (correct) score++;
      choices.forEach(choice => { choice.disabled = true; });
      choices[question.answer].classList.add("correct");
      if (!correct) choices[selection].classList.add("incorrect");
      const feedback = byId("quiz-feedback");
      feedback.hidden = false;
      feedback.textContent = (correct ? "Correct. " : "The answer is “" + question.choices[question.answer] + ".” ") + question.why;
      button.dataset.action = "next";
      button.textContent = questionIndex === quiz.length - 1 ? "See results" : "Next question";
    } else if (button.dataset.action === "start" || button.dataset.action === "next") {
      if (button.dataset.action === "start") {
        score = 0;
        questionIndex = -1;
      }
      questionIndex++;
      selection = -1;
      checked = false;
      showQuiz(true);
    }
  });
  const dialog = byId("quiz");
  const openButton = byId("quiz-open");
  const modal = typeof dialog.showModal === "function";
  function openQuiz() {
    if (dialog.hasAttribute("open")) return;
    if (modal) dialog.showModal();
    else {
      document.body.classList.add("quiz-fallback");
      dialog.setAttribute("role","dialog");
      dialog.setAttribute("aria-modal","true");
      dialog.setAttribute("open", "");
    }
    (quizContent.querySelector("h3, [data-action=start]") || byId("quiz-close")).focus();
  }
  function closeQuiz() {
    if (modal) dialog.close();
    else {
      document.body.classList.remove("quiz-fallback");
      dialog.removeAttribute("open");
      openButton.focus();
    }
  }
  openButton.addEventListener("click",openQuiz);
  byId("quiz-close").addEventListener("click",closeQuiz);
  dialog.addEventListener("keydown",event=>{
    if(!modal && event.key==="Escape") closeQuiz();
  });
  function openQuizFromLink() {
    if (location.hash === "#quiz") openQuiz();
  }
  window.addEventListener("hashchange",openQuizFromLink);
  showQuiz();
  openQuizFromLink();
})();
