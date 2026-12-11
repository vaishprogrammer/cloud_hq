const machine = document.getElementById('machine');
const startBtn = document.getElementById('startBtn');
const knobOverlay = document.getElementById('knobOverlay');
const statusText = document.getElementById('status');
const gumballs = document.getElementById('gumballs');
const ballLayers = [];

const prizeBall = document.getElementById('prizeBall');
const prizeBallImage = document.getElementById('prizeBallImage');
const resetBtn = document.getElementById('resetBtn');

const modalBackdrop = document.getElementById('modalBackdrop');
const closeModal = document.getElementById('closeModal');
const questionView = document.getElementById('questionView');
const questionCardSuccess = document.getElementById('successCard');
const questionText = document.getElementById('questionText');
const questionType = document.getElementById('questionType');
const answerArea = document.getElementById('answerArea');
const answerForm = document.getElementById('answerForm');
const errorText = document.getElementById('error');
const submitBtn = document.getElementById('submitBtn');
const againBtn = document.getElementById('againBtn');

const questions = [
  {
    id: "about",
    type: "contact",
    question: "(pss pss : this information is confidential and will only be accessible to Saluu for sending mail)",
    fields: [
      { name: "username", label: "Username", type: "text", required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "altContact", label: "Alt contact (phone number / socials)", type: "text" },
      { name: "address", label: "Address", type: "textarea" }
    ],
    newsletter: true
  },
  {
    id: "recently",
    type: "textarea",
    question: "what have you been upto?",
    note: "ive been watching movies lately! a few cozy Christmas ones, animated ones, and thrillers. wide concoction i know 😂 otherwise, just been working on music, gigs, etc.",
    placeholder: "ive been watching movies lately! a few cozy Christmas ones, animated ones, and thrillers. wide concoction i know 😂 otherwise, just been working on music, gigs, etc.",
    rows: 4
  },
  {
    id: "wish",
    type: "textarea",
    question: "if you could wish for anything, what object/concept tangible or intangible would you wish existed?",
    note: "id want the anywhere door, or ring the moon :p",
    placeholder: "id want the anywhere door, or ring the moon :p",
    rows: 4,
    intro: "ring ring : CLOUD HQ incoming -"
  },
  {
    id: "amy-rosa",
    type: "image-choice",
    question: "this or that",
    options: [
      { label: "Amy", image: "/assets/amy.jpg", value: "Amy" },
      { label: "Rosa", image: "/assets/rosa.jpg", value: "Rosa" }
    ]
  },
  {
    id: "animal",
    type: "textarea",
    question: "if you were an animal, what would you be and why?",
    placeholder: "I'd be a..."
  },
  {
    id: "food",
    type: "textarea",
    question: "if you had to eat one thing for a week straight, what would you eat?",
    placeholder: "Definitely..."
  },
  {
    id: "shape",
    type: "textarea",
    question: "what’s a shape that you like, and colour?",
    note: "ahaha mine’s a blob",
    placeholder: "ahaha mine’s a blob"
  },
  {
  id: "camera-roll",
  type: "upload",
  question: "Show me something pretty from your camera roll!",
  placeholder: "Choose a picture from your gallery..."
  }
];

const extraQuestions = [
  {
    id: "character",
    type: "textarea",
    question: "if you were a character of a film, cartoon, tv what would you choose to be, and why?",
    placeholder: "I'd choose..."
  },
  {
    id: "character-change",
    type: "textarea",
    question: "would you like to change anything about the character?",
    placeholder: "Maybe..."
  }
];

let activeQuestion = null;
let previousQuestion = null;
let busy = false;
// Newsletter signup state
let savedContactEmail = "";
let newsletterConfirmedEmail = "";
let newsletterPromptEmail = "";
let newsletterPromptCheckbox = null;
let answered = false;
let selectedBall = 1;

// Progress through the questionnaire
let requiredQuestionIndex = 0;
let bonusMode = false;
let bonusQuestionIndex = 0;

const requiredQuestionCount = 5;
const bonusQuestions = [
  ...questions.slice(requiredQuestionCount),
  ...extraQuestions
];

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));



function populateGlobe() {
  gumballs.innerHTML = '';
  ballLayers.length = 0;

  // Virtual dimensions of the original machine illustration
  const W = 1000;
  const H = 1500;

  // Approximate inner boundaries of the glass globe
  const cx = 500;
  const cy = 500;
  const rx = 340;
  const ry = 305;

  const radius = 43;
  const diameter = radius * 2;
  const count = 30;

  const settledBalls = [];

  // Check whether a ball fits inside the curved globe
  function insideGlobe(x, y) {
    const innerRx = rx - radius;
    const innerRy = ry - radius;

    return (
      ((x - cx) / innerRx) ** 2 +
      ((y - cy) / innerRy) ** 2
    ) <= 1;
  }

  // Drop balls individually using gravity and collisions
  for (let i = 0; i < count; i++) {

    let x = cx + (Math.random() - 0.5) * 100;
    let y = cy - ry + radius + 2;

    let vx = (Math.random() - 0.5) * 1.5;
    let vy = 0;

    for (let frame = 0; frame < 1800; frame++) {

      // Gravity
      vy += 0.28;
      x += vx;
      y += vy;

      // Slight air resistance
      vx *= 0.995;

      // Collision with the curved glass boundary
      const dx = x - cx;
      const dy = y - cy;

      const q =
        (dx / (rx - radius)) ** 2 +
        (dy / (ry - radius)) ** 2;

      if (q > 1) {
        const scale = 1 / Math.sqrt(q);

        x = cx + dx * scale;
        y = cy + dy * scale;

        // Bounce gently away from the glass
        vx *= -0.25;
        vy *= -0.12;
      }

      // Collision with previously settled balls
      for (const other of settledBalls) {
        const diffX = x - other.x;
        const diffY = y - other.y;

        const distance = Math.sqrt(
          diffX * diffX + diffY * diffY
        );

        if (distance < diameter && distance > 0) {
          const overlap = diameter - distance;

          const nx = diffX / distance;
          const ny = diffY / distance;

          // Push the falling ball out of the other ball
          x += nx * overlap;
          y += ny * overlap;

          // Lose some downward velocity on impact
          if (vy > 0) vy *= 0.15;

          // Let the ball roll sideways slightly
          vx += nx * 0.15;
        }
      }

      // Keep balls within the glass after collisions
      const finalDx = x - cx;
      const finalDy = y - cy;

      const finalQ =
        (finalDx / (rx - radius)) ** 2 +
        (finalDy / (ry - radius)) ** 2;

      if (finalQ > 1) {
        const scale = 1 / Math.sqrt(finalQ);
        x = cx + finalDx * scale;
        y = cy + finalDy * scale;
      }

      // Stop once the ball has settled
      if (frame > 300 && Math.abs(vy) < 0.08) {
        vy = 0;
        vx *= 0.9;
      }
    }

    settledBalls.push({ x, y });
  }

  // CREATE THE BACK LAYER
settledBalls.forEach((position, index) => {
  const ball = document.createElement('img');

  const ballNumber = (index % 7) + 1;

  ball.className = 'ball-sprite back-layer';
  ball.src = `/assets/ball-sprite-${ballNumber}.png`;
  ball.alt = '';

  // Slightly offset the duplicate so it peeks through
  // the gaps between the foreground balls
  const offsetX = index % 2 === 0 ? -18 : 18;
  const offsetY = -15;

  ball.style.position = 'absolute';
  ball.style.width = `${(diameter / W) * 100}%`;
  ball.style.left = `${(position.x + offsetX) / W * 100}%`;
  ball.style.top = `${(position.y + offsetY) / H * 100}%`;

  ball.style.transform = 'translate(-50%, -50%)';
  ball.style.zIndex = '1';

  gumballs.appendChild(ball);
  ballLayers.push(ball);
});

  // Create the actual illustrated ball elements
  settledBalls.forEach((position, index) => {
    const ball = document.createElement('img');

    const ballNumber = (index % 7) + 1;

    ball.className = 'ball-sprite';
    ball.src = `/assets/ball-sprite-${ballNumber}.png`;
    ball.alt = '';

    ball.style.position = 'absolute';
    ball.style.width = `${diameter / W * 100}%`;
    ball.style.left = `${position.x / W * 100}%`;
    ball.style.top = `${position.y / H * 100}%`;

    ball.style.transform = 'translate(-50%, -50%)';
    ball.style.zIndex = String(Math.round(position.y));

    gumballs.appendChild(ball);
    ballLayers.push(ball);
  });
}

populateGlobe();

function giveBallsIndividualMotion() {
  ballLayers.forEach(ball => {
    const random = (min, max) => min + Math.random() * (max - min);
    ball.style.setProperty('--duration', `${random(.45, 1.15)}s`);
    ball.style.setProperty('--delay', `${random(-1.2, 0)}s`);

    for (let point = 1; point <= 3; point++) {
      ball.style.setProperty(`--x${point}`, `${random(-12, 12)}px`);
      ball.style.setProperty(`--y${point}`, `${random(-14, 14)}px`);
    }
  });
}

function setKnobEnabled(enabled) {
  startBtn.disabled = !enabled;
  startBtn.setAttribute('aria-disabled', String(!enabled));
}

function openQuestion() {
  if (!activeQuestion) return;

  questionView.hidden = false;
  questionCardSuccess.hidden = true;
  questionText.textContent = activeQuestion.question;
  questionType.textContent =
    activeQuestion.type === 'multiple' ? 'CHOOSE ONE' :
    activeQuestion.type === 'upload' ? 'PICTURE PRIZE' : 'YOUR QUESTION';

  errorText.textContent = '';
  answerArea.innerHTML = '';

  if (activeQuestion.type === 'contact') {
  activeQuestion.fields.forEach(field => {
    const label = document.createElement('label');
    label.className = 'contact-field';

    label.textContent = field.label;

    const input = document.createElement(
      field.type === 'textarea' ? 'textarea' : 'input'
    );

    if (field.type !== 'textarea') {
      input.type = field.type;
    }

    input.name = field.name;
    input.placeholder = field.label;
    input.required = !!field.required;

    label.appendChild(input);
    answerArea.appendChild(label);
  });

  const newsletterLabel = document.createElement('label');
  newsletterLabel.className = 'newsletter-option';

  const newsletter = document.createElement('input');
  newsletter.type = 'checkbox';
  newsletter.name = 'newsletter';

  newsletter.addEventListener('change', () => {
  if (!newsletter.checked) return;

  const emailField = answerForm.querySelector(
    '.contact-field input[name="email"]'
  );

  const email = emailField?.value.trim();

  if (!email || !emailField.checkValidity()) {
    newsletter.checked = false;
    errorText.textContent = "Please enter a valid email address first.";
    emailField?.focus();
    return;
  }

  openNewsletterConfirmation(email, newsletter);
});

  newsletterLabel.append(
    newsletter,
    document.createTextNode(" Sign up for Saluu’s newsletter?")
  );

  answerArea.appendChild(newsletterLabel);

} else if (activeQuestion.type === 'text') {
  const input = document.createElement('input');
  input.type = 'text';
  input.name = 'answer';
  input.placeholder = activeQuestion.placeholder;
  input.required = true;
  answerArea.appendChild(input);

} else if (activeQuestion.type === 'textarea') {
  const textarea = document.createElement('textarea');
  textarea.name = 'answer';
  textarea.placeholder = activeQuestion.placeholder;
  textarea.rows = activeQuestion.rows || 4;
  textarea.required = true;
  answerArea.appendChild(textarea);

} else if (activeQuestion.type === 'multiple') {
  const options = document.createElement('div');
  options.className = 'options';

  activeQuestion.options.forEach((option, index) => {
    const label = document.createElement('label');
    label.className = 'option';

    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'answer';
    radio.value = option;
    radio.required = index === 0;

    label.append(radio, document.createTextNode(option));
    options.appendChild(label);

  });

  answerArea.appendChild(options);

} else if (activeQuestion.type === 'image-choice') {
  const options = document.createElement('div');
  options.className = 'image-options';

  activeQuestion.options.forEach(option => {
    const label = document.createElement('label');
    label.className = 'image-option';

    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'answer';
    radio.value = option.value;
    radio.required = true;

    const image = document.createElement('img');
    image.src = option.image;
    image.alt = option.label;

    const caption = document.createElement('span');
    caption.textContent = option.label;

    label.append(radio, image, caption);
    options.appendChild(label);
  });

  answerArea.appendChild(options);

} else if (activeQuestion.type === 'upload') {
  const label = document.createElement('label');
  label.className = 'upload-box';
  label.append(document.createTextNode(activeQuestion.placeholder));

  const input = document.createElement('input');
  input.type = 'file';
  input.name = 'picture';
  input.accept = 'image/png,image/jpeg,image/webp,image/gif';
  input.required = true;

  label.appendChild(input);
  answerArea.appendChild(label);

} else if (activeQuestion.type === 'upload') {
  const label = document.createElement('label');
  label.className = 'upload-box';
  label.append(document.createTextNode(activeQuestion.placeholder));

  const input = document.createElement('input');
  input.type = 'file';
  input.name = 'picture';
  input.accept = 'image/png,image/jpeg,image/webp,image/gif';
  input.required = true;

  label.appendChild(input);
  answerArea.appendChild(label);
}

  modalBackdrop.hidden = false;
  setTimeout(() => answerArea.querySelector('input,textarea')?.focus(), 100);
}

function closeQuestion() {
  modalBackdrop.hidden = true;
}

async function startRound() {
  if (busy) return;

  busy = true;
  setKnobEnabled(false);

  // If a previous ball/question was waiting, clear it for the new round.
  activeQuestion = null;
  answered = false;
  prizeBall.hidden = true;
  prizeBall.disabled = false;
  modalBackdrop.hidden = true;
  questionView.hidden = false;
  questionCardSuccess.hidden = true;
  resetBtn.hidden = true;

  //statusText.textContent = 'Turning the knob...';

  // Rotate the illustrated knob, then let it spring back.
  machine.classList.add('turning');
  await wait(760);
  machine.classList.remove('turning');

  // Shake the seven illustrated balls independently while the machine runs.
  giveBallsIndividualMotion();
  machine.classList.add('is-spinning');
  //statusText.textContent = 'The gumballs are mixing...';
  await wait(1550);
  machine.classList.remove('is-spinning');

  // Choose a different question from the previous round when possible.
  // Required questions are asked in order.
// Bonus questions become available after the final screen.
if (!bonusMode) {
  activeQuestion = questions[requiredQuestionIndex];
} else {
  activeQuestion =
    bonusQuestions[bonusQuestionIndex % bonusQuestions.length];

  bonusQuestionIndex++;
}

previousQuestion = activeQuestion;

  // Pick one of the supplied ball illustrations for the collection tray.
  selectedBall = Math.floor(Math.random() * 7) + 1;
  prizeBallImage.src = `/assets/ball-sprite-${selectedBall}.png`;

  prizeBall.hidden = false;
  prizeBall.classList.remove('dropping');
  void prizeBall.offsetWidth;
  prizeBall.classList.add('dropping');

  //statusText.textContent = 'Your gumball landed! Pick it up to reveal your question.';
  setKnobEnabled(true);
  busy = false;
}

startBtn.addEventListener('click', startRound);

prizeBall.addEventListener('click', () => {
  if (!activeQuestion || busy || answered) return;
  openQuestion();
});

closeModal.addEventListener('click', closeQuestion);

modalBackdrop.addEventListener('click', event => {
  if (event.target === modalBackdrop) closeQuestion();
});

answerForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!activeQuestion || busy || answered) return;

  errorText.textContent = '';
  busy = true;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending to HQ...';

  const data = new FormData();
  data.append('question', activeQuestion.question);

  const selected = answerForm.querySelector('input[name="answer"]:checked');
  const textInput = answerForm.querySelector('input[name="answer"][type="text"]');
  const textarea = answerForm.querySelector('textarea[name="answer"]');
  const fileInput = answerForm.querySelector('input[name="picture"]');

  if (activeQuestion.type === 'contact') {
  const fields = answerForm.querySelectorAll(
    '.contact-field input, .contact-field textarea'
  );

  const contactEmailField = answerForm.querySelector(
  '.contact-field input[name="email"]'
    );

    savedContactEmail = contactEmailField?.value.trim() || "";

  const details = [...fields].map(field =>
    `${field.name}: ${field.value.trim()}`
  );

  const newsletter = answerForm.querySelector(
    'input[name="newsletter"]'
  );

  details.push(
    `Newsletter opt-in: ${newsletter?.checked ? 'Yes' : 'No'}`
  );

  if (newsletterConfirmedEmail) {
  details.push(`Newsletter signup email: ${newsletterConfirmedEmail}`);
}

  data.append('answer', details.join('\n'));

} else if (selected) {
  data.append('answer', selected.value);
} else if (textInput) {
  data.append('answer', textInput.value.trim());
} else if (textarea) {
  data.append('answer', textarea.value.trim());
}

  if (fileInput?.files?.[0]) data.append('picture', fileInput.files[0]);

  try {
    const response = await fetch('/api/answer', { method: 'POST', body: data });
    const result = await response.json();

    if (!response.ok) throw new Error(result.error || 'Unable to send your answer.');

    answered = true;
questionView.hidden = true;
questionCardSuccess.hidden = false;

// Advance the compulsory question counter only after
// the server confirms that the email was sent.
if (!bonusMode) {
  requiredQuestionIndex++;
}

// After question five, show the cat over the thank-you popup.
if (!bonusMode && requiredQuestionIndex === requiredQuestionCount) {
  document.getElementById('allDoneBackdrop').hidden = false;
}
  } catch (error) {
    errorText.textContent = error.message || 'Something went wrong. Please try again.';
  } finally {
    busy = false;
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send to HQ ↗';
  }
});

function resetGame() {
  activeQuestion = null;
  answered = false;
  busy = false;

  prizeBall.hidden = true;
  prizeBall.disabled = false;

  modalBackdrop.hidden = true;
  questionView.hidden = false;
  questionCardSuccess.hidden = true;

  machine.classList.remove('turning', 'is-spinning');
  setKnobEnabled(true);

  //statusText.textContent = 'Turn the little knob to play again.';
  resetBtn.hidden = true;
}

againBtn.addEventListener('click', resetGame);
resetBtn.addEventListener('click', resetGame);

// READ ME desktop icon
const readMeBtn = document.getElementById('readMeBtn');
const readMeBackdrop = document.getElementById('readMeBackdrop');
const readMeClose = document.getElementById('readMeClose');

readMeBtn.addEventListener('click', () => {
  readMeBackdrop.hidden = false;
});

readMeClose.addEventListener('click', () => {
  readMeBackdrop.hidden = true;
});

readMeBackdrop.addEventListener('click', event => {
  if (event.target === readMeBackdrop) {
    readMeBackdrop.hidden = true;
  }
});

/* =================================
   ALL DONE + LINKS + COUNTDOWN
================================= */

const allDoneBackdrop = document.getElementById('allDoneBackdrop');
const allDoneOkay = document.getElementById('allDoneOkay');

const linksBackdrop = document.getElementById('linksBackdrop');
const linksClose = document.getElementById('linksClose');

const playMoreBtn = document.getElementById('playMoreBtn');

let countdownTimer = null;
let secondsLeft = 15;

// Cat popup: Okay opens the links window.
allDoneOkay.addEventListener('click', () => {
  allDoneBackdrop.hidden = true;
  linksBackdrop.hidden = false;

  startPlayMoreCountdown();
});

// Countdown runs independently of whether links are opened.
function startPlayMoreCountdown() {
  clearInterval(countdownTimer);

  secondsLeft = 15;
  playMoreBtn.disabled = true;
  playMoreBtn.textContent = `Play more in ${secondsLeft} seconds`;

  countdownTimer = setInterval(() => {
    secondsLeft--;

    if (secondsLeft > 0) {
      playMoreBtn.textContent =
        `Play more in ${secondsLeft} seconds`;
    } else {
      clearInterval(countdownTimer);
      playMoreBtn.disabled = false;
      playMoreBtn.textContent = 'Play more!';
    }
  }, 1000);
}

// Close the links window without stopping the countdown.
linksClose.addEventListener('click', () => {
  linksBackdrop.hidden = true;
});

// Play more unlocks the optional questions.
playMoreBtn.addEventListener('click', () => {
  if (playMoreBtn.disabled) return;

  clearInterval(countdownTimer);

  bonusMode = true;
  linksBackdrop.hidden = true;

  resetGame();
});

/* =================================
   NEWSLETTER CONFIRMATION
================================= */

const newsletterConfirmBackdrop =
  document.getElementById('newsletterConfirmBackdrop');

const newsletterConfirmClose =
  document.getElementById('newsletterConfirmClose');

const newsletterConfirmMessage =
  document.getElementById('newsletterConfirmMessage');

const newsletterAlternateEmailArea =
  document.getElementById('newsletterAlternateEmailArea');

const newsletterAlternateEmail =
  document.getElementById('newsletterAlternateEmail');

const newsletterConfirmError =
  document.getElementById('newsletterConfirmError');

const newsletterYes = document.getElementById('newsletterYes');
const newsletterNo = document.getElementById('newsletterNo');
const newsletterSend = document.getElementById('newsletterSend');

const finalNewsletter = document.getElementById('finalNewsletter');


function openNewsletterConfirmation(email, checkbox) {
  newsletterPromptEmail = email || "";
  newsletterPromptCheckbox = checkbox;

  newsletterConfirmBackdrop.hidden = false;

  newsletterConfirmMessage.textContent = newsletterPromptEmail
    ? `Would you like us to use ${newsletterPromptEmail} for Saluu's newsletter?`
    : "Please enter an email address for Saluu's newsletter.";

  newsletterAlternateEmailArea.hidden = true;
  newsletterAlternateEmail.value = "";

  newsletterConfirmError.textContent = "";

  newsletterYes.hidden = !newsletterPromptEmail;
  newsletterNo.hidden = !newsletterPromptEmail;
  newsletterSend.hidden = !!newsletterPromptEmail;
}


function closeNewsletterConfirmation() {
  newsletterConfirmBackdrop.hidden = true;

  // If they close without confirming, undo the checkbox selection.
  if (
    newsletterPromptCheckbox &&
    !newsletterConfirmedEmail
  ) {
    newsletterPromptCheckbox.checked = false;
  }

  newsletterPromptCheckbox = null;
}


async function sendNewsletterSignup(email) {
  const cleanEmail = String(email || "").trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    newsletterConfirmError.textContent =
      "Please enter a valid email address.";
    return;
  }

  // Avoid sending the same signup notification twice.
  if (cleanEmail === newsletterConfirmedEmail.toLowerCase()) {
    newsletterConfirmBackdrop.hidden = true;
    newsletterPromptCheckbox = null;
    return;
  }

  newsletterSend.disabled = true;
  newsletterYes.disabled = true;
  newsletterNo.disabled = true;
  newsletterConfirmError.textContent = "Sending to HQ...";

  try {
    const response = await fetch('/api/newsletter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email: cleanEmail })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Newsletter signup failed.");
    }

    newsletterConfirmedEmail = cleanEmail;

    // Remember the address for the final checkbox too.
    if (!savedContactEmail) {
      savedContactEmail = cleanEmail;
    }

    newsletterConfirmBackdrop.hidden = true;
    newsletterPromptCheckbox = null;

  } catch (error) {
    newsletterConfirmError.textContent =
      error.message || "Something went wrong. Please try again.";

  } finally {
    newsletterSend.disabled = false;
    newsletterYes.disabled = false;
    newsletterNo.disabled = false;
  }
}


// YES: use the email already entered.
newsletterYes.addEventListener('click', () => {
  sendNewsletterSignup(newsletterPromptEmail);
});


// NO: ask for a different email.
newsletterNo.addEventListener('click', () => {
  newsletterConfirmMessage.textContent =
    "No problem! Which email address would you prefer us to use?";

  newsletterAlternateEmailArea.hidden = false;

  newsletterYes.hidden = true;
  newsletterNo.hidden = true;
  newsletterSend.hidden = false;

  newsletterConfirmError.textContent = "";
  newsletterAlternateEmail.focus();
});


// Confirm the alternative email.
newsletterSend.addEventListener('click', () => {
  sendNewsletterSignup(newsletterAlternateEmail.value);
});

newsletterAlternateEmail.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    event.preventDefault();
    sendNewsletterSignup(newsletterAlternateEmail.value);
  }
});


// Close the confirmation popup.
newsletterConfirmClose.addEventListener(
  'click',
  closeNewsletterConfirmation
);

newsletterConfirmBackdrop.addEventListener('click', event => {
  if (event.target === newsletterConfirmBackdrop) {
    closeNewsletterConfirmation();
  }
});


// FINAL NEWSLETTER CHECKBOX
finalNewsletter.addEventListener('change', () => {
  if (!finalNewsletter.checked) return;

  openNewsletterConfirmation(savedContactEmail, finalNewsletter);
});
