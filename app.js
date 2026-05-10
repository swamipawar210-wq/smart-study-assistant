const state = {
  quizIndex: 0,
  quizScore: 0,
  timerRunning: false,
  secondsLeft: 25 * 60,
  roomMode: "focus",
  studyKit: {
    title: "Photosynthesis made easy",
    summary: [
      "Plants use sunlight, water, and carbon dioxide to make glucose, which is their food.",
      "Chlorophyll is the green pigment that captures light energy inside leaves.",
      "Oxygen is released as a useful by-product during the process.",
      "Photosynthesis happens mainly in chloroplasts, which work like tiny energy factories.",
      "The simple formula is carbon dioxide + water + light energy -> glucose + oxygen."
    ],
    explanation:
      "Think of a leaf as a small kitchen. Sunlight is the power, water and carbon dioxide are the ingredients, and glucose is the food the plant prepares for itself.",
    quiz: [
      {
        question: "Which pigment helps leaves capture sunlight?",
        options: ["Chlorophyll", "Hemoglobin", "Keratin", "Insulin"],
        answer: 0
      },
      {
        question: "What food do plants make during photosynthesis?",
        options: ["Protein", "Glucose", "Salt", "Oxygen"],
        answer: 1
      },
      {
        question: "Where does photosynthesis mainly happen?",
        options: ["Roots", "Stem bark", "Chloroplasts", "Flowers"],
        answer: 2
      }
    ],
    cards: [
      ["Photosynthesis", "The process plants use to make food from light, water, and carbon dioxide."],
      ["Chlorophyll", "The green pigment that absorbs sunlight in plant leaves."],
      ["Chloroplast", "The cell part where photosynthesis takes place."],
      ["Glucose", "The sugar plants create and use for energy."],
      ["Oxygen", "The gas released during photosynthesis."],
      ["Carbon dioxide", "A gas plants take in from the air to help make glucose."]
    ],
    plan: [
      ["08:00", "Read the 5-point summary", "10 min"],
      ["12:30", "Flip flashcards twice", "12 min"],
      ["17:00", "Take the practice quiz", "8 min"],
      ["20:30", "Rewrite weak points in your own words", "15 min"]
    ]
  }
};

const views = document.querySelectorAll(".view");
const navItems = document.querySelectorAll(".nav-item");
const viewTargets = document.querySelectorAll("[data-view-target]");
const fileInput = document.querySelector("#fileInput");
const fileName = document.querySelector("#fileName");
const questionInput = document.querySelector("#questionInput");
const generateBtn = document.querySelector("#generateBtn");
const askAnotherBtn = document.querySelector("#askAnotherBtn");
const focusTime = document.querySelector("#focusTime");
const timerToggle = document.querySelector("#timerToggle");

function refreshIcons() {
  if (window.lucide?.createIcons) {
    lucide.createIcons();
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showView(id) {
  views.forEach((view) => view.classList.toggle("active", view.id === id));
  navItems.forEach((item) => item.classList.toggle("active", item.dataset.view === id));
  if (id === "study-room") {
    setTimeout(() => window.dispatchEvent(new Event("resize")), 80);
  }
}

navItems.forEach((item) => item.addEventListener("click", () => showView(item.dataset.view)));
viewTargets.forEach((button) => button.addEventListener("click", () => showView(button.dataset.viewTarget)));
document.querySelector(".brand").addEventListener("click", (event) => {
  event.preventDefault();
  showView("home");
});

function renderStudyKit() {
  document.querySelector("#summaryTitle").textContent = state.studyKit.title;
  document.querySelector("#summaryList").innerHTML = state.studyKit.summary.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  document.querySelector("#easyExplanation").textContent = state.studyKit.explanation;
  document.querySelector("#flashcardGrid").innerHTML = state.studyKit.cards
    .map(
      ([front, back]) => `
        <button class="flashcard" type="button" aria-label="Flashcard ${escapeHtml(front)}">
          <span class="flashcard-inner">
            <span class="flash-face"><small>Question</small><strong>${escapeHtml(front)}</strong><small>Tap to flip</small></span>
            <span class="flash-face flash-back"><small>Answer</small><strong>${escapeHtml(back)}</strong><small>Tap to return</small></span>
          </span>
        </button>`
    )
    .join("");
  document.querySelectorAll(".flashcard").forEach((card) => {
    card.addEventListener("click", () => card.classList.toggle("flipped"));
  });
  document.querySelector("#studyPlan").innerHTML = state.studyKit.plan
    .map(
      ([time, task, length]) =>
        `<div class="plan-item"><time>${escapeHtml(time)}</time><strong>${escapeHtml(task)}</strong><span>${escapeHtml(length)}</span></div>`
    )
    .join("");
  renderQuiz();
}

async function buildKitFromPrompt(text) {
  const cleanText = text.trim() || "your uploaded lesson";
  const lowerText = cleanText.toLowerCase();
  const topic = getTopic(cleanText);
  const shortTopic = topic.length > 56 ? `${topic.slice(0, 56)}...` : topic;
  const answerData = await getDirectAnswer(cleanText, lowerText, topic);
  const answer = answerData.answer;
  state.quizIndex = 0;
  state.quizScore = 0;
  state.studyKit = {
    title: `Answer for ${shortTopic.charAt(0).toUpperCase()}${shortTopic.slice(1)}`,
    summary: [
      `Main topic: ${topic}.`,
      `Simple answer: ${answer}`,
      "Important details should be revised as short points instead of long paragraphs.",
      "For exams, focus on the definition, key parts, examples, and common mistakes.",
      "Use active recall: read the answer once, then try to explain it without looking."
    ],
    explanation: answer,
    quiz: [
      {
        question: `What is the main topic of your question?`,
        options: [answerData.topic, "A random chapter", "Only grammar", "Only dates"],
        answer: 0
      },
      {
        question: answerData.quiz[0].question,
        options: answerData.quiz[0].options,
        answer: answerData.quiz[0].answer
      },
      {
        question: answerData.quiz[1].question,
        options: answerData.quiz[1].options,
        answer: answerData.quiz[1].answer
      }
    ],
    cards: [
      [answerData.topic, answer],
      ["Definition", answerData.cards[0]],
      ["Key point", answerData.cards[1]],
      ["Example", answerData.cards[2]],
      ["Recall", `Close the notes and explain ${answerData.topic} aloud in your own words.`],
      ["Quiz focus", `Practice short questions related to ${answerData.topic}.`]
    ],
    plan: [
      ["09:00", "Read summary and highlight weak points", "10 min"],
      ["13:00", "Review flashcards with active recall", "12 min"],
      ["18:00", "Complete quiz and note mistakes", "10 min"],
      ["21:00", "Revise only the missed concepts", "15 min"]
    ]
  };
}

function topicPack(topic, answer, cards, quiz) {
  return { topic, answer, cards, quiz };
}

const knowledgeBase = [
  {
    match: ["dna", "deoxyribonucleic"],
    data: topicPack(
      "DNA",
      "DNA, or deoxyribonucleic acid, is the molecule that carries genetic information in living things. It works like an instruction book for the body, telling cells how to grow, function, and pass traits from parents to children.",
      [
        "DNA is the full set of genetic instructions inside most living cells.",
        "It has a double helix shape, like a twisted ladder.",
        "For example, DNA helps decide traits such as eye color, hair type, and some inherited conditions."
      ],
      [
        {
          question: "What does DNA mainly carry?",
          options: ["Genetic information", "Only oxygen", "Digestive juices", "Sunlight"],
          answer: 0
        },
        {
          question: "What shape is DNA commonly described as?",
          options: ["Double helix", "Flat square", "Straight line", "Circle only"],
          answer: 0
        }
      ]
    )
  },
  {
    match: ["photosynthesis"],
    data: topicPack(
      "Photosynthesis",
      "Photosynthesis is the process where green plants use sunlight, water, and carbon dioxide to make glucose as food. Oxygen is released during this process.",
      [
        "Plants make their own food using light energy.",
        "Chlorophyll captures sunlight in the leaves.",
        "For example, a leaf uses sunlight during the day to produce glucose."
      ],
      [
        {
          question: "Which pigment helps leaves capture sunlight?",
          options: ["Chlorophyll", "Hemoglobin", "Keratin", "Insulin"],
          answer: 0
        },
        {
          question: "What food do plants make during photosynthesis?",
          options: ["Glucose", "Salt", "Protein only", "Oxygen only"],
          answer: 0
        }
      ]
    )
  },
  {
    match: ["gravity"],
    data: topicPack(
      "Gravity",
      "Gravity is the force that pulls objects toward each other. On Earth, it pulls things toward the ground and keeps planets moving around the Sun.",
      [
        "Gravity is an attractive force between objects with mass.",
        "Earth's gravity pulls objects downward.",
        "For example, a ball falls back to the ground because of gravity."
      ],
      [
        {
          question: "What does gravity do on Earth?",
          options: ["Pulls objects downward", "Creates food", "Changes water into gas", "Produces light"],
          answer: 0
        },
        {
          question: "Gravity is a type of what?",
          options: ["Force", "Color", "Sound", "Plant cell"],
          answer: 0
        }
      ]
    )
  },
  {
    match: ["fraction", "fractions"],
    data: topicPack(
      "Fractions",
      "A fraction shows a part of a whole. The top number tells how many parts are taken, and the bottom number tells how many equal parts the whole is divided into.",
      [
        "The numerator is the top number.",
        "The denominator is the bottom number.",
        "For example, 1/2 means one out of two equal parts."
      ],
      [
        {
          question: "What does the denominator show?",
          options: ["Total equal parts", "Parts taken", "Only the answer", "The page number"],
          answer: 0
        },
        {
          question: "In 3/4, which number is the numerator?",
          options: ["3", "4", "7", "1"],
          answer: 0
        }
      ]
    )
  },
  {
    match: ["cell", "cells"],
    data: topicPack(
      "Cells",
      "A cell is the basic unit of life. Living things are made of cells, and each cell carries out important functions that help the organism live.",
      [
        "Cells are the smallest living units.",
        "Different cell parts do different jobs.",
        "For example, plant cells have a cell wall, but animal cells do not."
      ],
      [
        {
          question: "What is a cell often called?",
          options: ["Basic unit of life", "A type of planet", "A chemical only", "A number"],
          answer: 0
        },
        {
          question: "Which cells usually have a cell wall?",
          options: ["Plant cells", "Animal cells", "Red blood cells only", "Nerve cells only"],
          answer: 0
        }
      ]
    )
  },
  {
    match: ["democracy"],
    data: topicPack(
      "Democracy",
      "Democracy is a system of government where people choose their leaders by voting and have a voice in important decisions.",
      [
        "Citizens take part by voting.",
        "Leaders are expected to represent the people.",
        "For example, elections are an important part of democracy."
      ],
      [
        {
          question: "How do people usually choose leaders in a democracy?",
          options: ["By voting", "By lottery only", "By force", "By ignoring citizens"],
          answer: 0
        },
        {
          question: "What is an important part of democracy?",
          options: ["Elections", "No rights", "No public voice", "No rules"],
          answer: 0
        }
      ]
    )
  },
  {
    match: ["noun", "nouns"],
    data: topicPack(
      "Nouns",
      "A noun is a word that names a person, place, thing, or idea, such as student, school, book, or honesty.",
      [
        "Nouns name people, places, things, or ideas.",
        "Proper nouns name specific people or places.",
        "For example, teacher, India, table, and kindness are nouns."
      ],
      [
        {
          question: "What does a noun name?",
          options: ["A person, place, thing, or idea", "Only an action", "Only a color", "Only a sound"],
          answer: 0
        },
        {
          question: "Which word is a noun?",
          options: ["School", "Quickly", "Run", "Very"],
          answer: 0
        }
      ]
    )
  }
];

async function getDirectAnswer(text, lowerText, topic) {
  const known = knowledgeBase.find((entry) => entry.match.some((word) => lowerText.includes(word)));
  if (known) return known.data;

  const cleanTopic = topic === "your topic" ? "this topic" : topic;
  const readableTopic = `${cleanTopic.charAt(0).toUpperCase()}${cleanTopic.slice(1)}`;
  const onlineAnswer = await fetchTopicSummary(readableTopic);
  if (onlineAnswer) {
    return createTopicPackFromAnswer(readableTopic, onlineAnswer);
  }

  return topicPack(
    readableTopic,
    `I could not find a live explanation for ${readableTopic}. A good answer should include what it means, the key facts, why it matters, and one example from your lesson notes.`,
    [
      `Write one clear definition of ${readableTopic}.`,
      `List the two or three most important facts about ${readableTopic}.`,
      `Add one example that shows how ${readableTopic} works.`
    ],
    [
      {
        question: `What should you understand first about ${readableTopic}?`,
        options: ["The basic meaning", "Every line by memory", "Only the spelling", "Nothing before the quiz"],
        answer: 0
      },
      {
        question: `Which revision method is best for ${readableTopic}?`,
        options: ["One clear idea per flashcard", "Copying full pages", "Skipping examples", "Studying without testing"],
        answer: 0
      }
    ]
  );
}

async function fetchTopicSummary(topic) {
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&origin=*&list=search&srsearch=${encodeURIComponent(topic)}&format=json&srlimit=1`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const searchResponse = await fetch(searchUrl, { signal: controller.signal });
    if (!searchResponse.ok) return "";
    const searchData = await searchResponse.json();
    const title = searchData.query?.search?.[0]?.title || topic;
    const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    const summaryResponse = await fetch(summaryUrl, { signal: controller.signal });
    if (!summaryResponse.ok) return "";
    const summaryData = await summaryResponse.json();
    return summaryData.extract || "";
  } catch (error) {
    return "";
  } finally {
    clearTimeout(timeout);
  }
}

function createTopicPackFromAnswer(topic, answer) {
  const sentences = answer
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const first = sentences[0] || answer;
  const second = sentences[1] || `It is important to understand the main features of ${topic}.`;
  const third = sentences[2] || `Use examples to remember ${topic} more clearly.`;
  const keywords = extractKeywords(`${topic} ${answer}`);
  const correctKeyword = keywords[0] || topic;

  return topicPack(
    topic,
    answer,
    [first, second, third],
    [
      {
        question: `What is ${topic} mainly related to?`,
        options: [correctKeyword, "A random page number", "Only handwriting", "A timer setting"],
        answer: 0
      },
      {
        question: `Which statement best explains ${topic}?`,
        options: [first, "It is unrelated to the asked topic.", "It only means making flashcards.", "It is only a quiz score."],
        answer: 0
      }
    ]
  );
}

function extractKeywords(text) {
  const stopWords = new Set([
    "about", "after", "also", "and", "are", "because", "been", "being", "but", "can",
    "for", "from", "has", "have", "into", "its", "more", "most", "not", "one",
    "that", "the", "their", "this", "was", "were", "with", "which", "who", "will"
  ]);
  return [...new Set(
    text
      .replace(/[^\w\s-]/g, " ")
      .split(/\s+/)
      .map((word) => word.trim())
      .filter((word) => word.length > 3 && !stopWords.has(word.toLowerCase()))
  )].slice(0, 5);
}

function getTopic(text) {
  const cleaned = text
    .replace(/\b(explain|what is|what are|who is|who was|where is|where was|when is|when was|why is|why was|how is|how does|define|describe|tell me about|make|quiz|questions|question|answer|simple words|in simple words|for revision|please|give me|write about)\b/gi, "")
    .replace(/[^\w\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "your topic";
  return cleaned.split(" ").slice(0, 8).join(" ");
}


function renderQuiz() {
  const quiz = state.studyKit.quiz;
  const item = quiz[state.quizIndex];
  document.querySelector("#quizCount").textContent = `Question ${state.quizIndex + 1} of ${quiz.length}`;
  document.querySelector("#quizScore").textContent = `Score ${state.quizScore}`;
  document.querySelector("#quizQuestion").textContent = item.question;
  document.querySelector("#quizOptions").innerHTML = item.options
    .map((option, index) => `<button type="button" data-answer="${index}">${escapeHtml(option)}</button>`)
    .join("");
  document.querySelectorAll("#quizOptions button").forEach((button) => {
    button.addEventListener("click", () => {
      const answer = Number(button.dataset.answer);
      const buttons = document.querySelectorAll("#quizOptions button");
      buttons.forEach((btn) => (btn.disabled = true));
      if (answer === item.answer) {
        state.quizScore += 1;
        button.classList.add("correct");
      } else {
        button.classList.add("wrong");
        buttons[item.answer].classList.add("correct");
      }
      document.querySelector("#quizScore").textContent = `Score ${state.quizScore}`;
    });
  });
}

document.querySelector("#nextQuiz").addEventListener("click", () => {
  state.quizIndex = (state.quizIndex + 1) % state.studyKit.quiz.length;
  renderQuiz();
});

fileInput.addEventListener("change", () => {
  fileName.textContent = fileInput.files[0]?.name || "PDF, image, text file, or class notes";
});

generateBtn.addEventListener("click", async () => {
  const originalText = generateBtn.innerHTML;
  generateBtn.disabled = true;
  generateBtn.innerHTML = '<span data-lucide="loader-circle"></span> Generating answer...';
  refreshIcons();
  try {
    await buildKitFromPrompt(questionInput.value);
    renderStudyKit();
    showView("summary");
  } finally {
    generateBtn.disabled = false;
    generateBtn.innerHTML = originalText;
    refreshIcons();
  }
});

askAnotherBtn.addEventListener("click", () => {
  showView("upload");
  requestAnimationFrame(() => {
    questionInput.focus();
    questionInput.select();
  });
});

function formatTime(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

setInterval(() => {
  if (!state.timerRunning) return;
  state.secondsLeft = Math.max(0, state.secondsLeft - 1);
  focusTime.textContent = formatTime(state.secondsLeft);
  if (state.secondsLeft === 0) {
    state.timerRunning = false;
    timerToggle.innerHTML = '<span data-lucide="rotate-ccw"></span>';
    refreshIcons();
  }
}, 1000);

timerToggle.addEventListener("click", () => {
  if (state.secondsLeft === 0) state.secondsLeft = 25 * 60;
  state.timerRunning = !state.timerRunning;
  timerToggle.innerHTML = state.timerRunning ? '<span data-lucide="pause"></span>' : '<span data-lucide="play"></span>';
  refreshIcons();
});

const modeText = {
  focus: ["Focus mode", "A warm desk, soft light, and a clear target for the next 25 minutes."],
  revision: ["Revision mode", "Flashcards and quick notes stay close, so review feels light and repeatable."],
  exam: ["Exam prep", "Sharper light, tighter timer, and a practice-first desk for final preparation."]
};

document.querySelectorAll(".mode").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".mode").forEach((mode) => mode.classList.remove("active"));
    button.classList.add("active");
    state.roomMode = button.dataset.mode;
    document.querySelector("#roomModeTitle").textContent = modeText[state.roomMode][0];
    document.querySelector("#roomModeText").textContent = modeText[state.roomMode][1];
  });
});

function createStudyScene(canvas, large = false) {
  if (!window.THREE || !canvas) return;
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(large ? 5.2 : 4.2, large ? 3.6 : 3, large ? 6.5 : 5.5);
  camera.lookAt(0, 0.6, 0);

  const group = new THREE.Group();
  scene.add(group);

  const materials = {
    desk: new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.55, metalness: 0.08 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd8b768, roughness: 0.34, metalness: 0.35 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xf4ead5, roughness: 0.8 }),
    book: new THREE.MeshStandardMaterial({ color: 0x264a50, roughness: 0.62 }),
    rose: new THREE.MeshStandardMaterial({ color: 0x8f4d5b, roughness: 0.52 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x6fd7c5, emissive: 0x123b36, roughness: 0.2 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x171920, roughness: 0.7 })
  };

  const desk = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.24, 2.7), materials.desk);
  desk.position.y = 0;
  group.add(desk);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3, 0.1), new THREE.MeshStandardMaterial({ color: 0x151821, roughness: 0.9 }));
  backWall.position.set(0, 1.35, -1.45);
  group.add(backWall);

  const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.88), materials.dark);
  laptopBase.position.set(-0.75, 0.22, 0.05);
  group.add(laptopBase);

  const laptopScreen = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.92, 0.08), materials.screen);
  laptopScreen.position.set(-0.75, 0.77, -0.38);
  laptopScreen.rotation.x = -0.12;
  group.add(laptopScreen);

  const paper = new THREE.Mesh(new THREE.BoxGeometry(1, 0.025, 1.25), materials.paper);
  paper.position.set(0.82, 0.24, 0.05);
  paper.rotation.y = -0.16;
  group.add(paper);

  const bookOne = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.16, 0.78), materials.book);
  bookOne.position.set(0.6, 0.36, -0.7);
  bookOne.rotation.y = 0.12;
  group.add(bookOne);

  const bookTwo = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.72), materials.rose);
  bookTwo.position.set(0.68, 0.52, -0.7);
  bookTwo.rotation.y = 0.12;
  group.add(bookTwo);

  const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 18), materials.gold);
  lampStand.position.set(1.68, 0.79, -0.2);
  lampStand.rotation.z = -0.34;
  group.add(lampStand);

  const lampHead = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.46, 28), materials.gold);
  lampHead.position.set(1.34, 1.28, -0.32);
  lampHead.rotation.z = 0.28;
  group.add(lampHead);

  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 24, 24),
    new THREE.MeshStandardMaterial({ color: 0xf2d994, emissive: 0xf2d994, emissiveIntensity: 1.2 })
  );
  orb.position.set(1.22, 1.02, -0.18);
  group.add(orb);

  const flashcards = new THREE.Group();
  for (let index = 0; index < 5; index += 1) {
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.035, 0.3), materials.paper);
    card.position.set(-1.45 + index * 0.13, 0.29 + index * 0.038, 0.68);
    card.rotation.y = 0.35;
    card.rotation.z = index * 0.05;
    flashcards.add(card);
  }
  group.add(flashcards);

  const particles = new THREE.Group();
  const particleMaterial = new THREE.MeshStandardMaterial({ color: 0xf2d994, emissive: 0x6d5220, roughness: 0.5 });
  for (let index = 0; index < 18; index += 1) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), particleMaterial);
    dot.position.set(Math.sin(index) * 1.8, 0.75 + (index % 6) * 0.22, Math.cos(index * 1.7) * 0.9);
    particles.add(dot);
  }
  group.add(particles);

  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const keyLight = new THREE.PointLight(0xf2d994, 2.2, 8);
  keyLight.position.set(1.15, 1.45, 0.2);
  scene.add(keyLight);
  const coolLight = new THREE.PointLight(0x6fd7c5, 1.2, 8);
  coolLight.position.set(-2.6, 1.2, 1.7);
  scene.add(coolLight);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function animate(time) {
    resize();
    const t = time * 0.001;
    group.rotation.y = Math.sin(t * 0.35) * 0.12;
    flashcards.rotation.y = Math.sin(t * 1.2) * 0.1;
    orb.scale.setScalar(1 + Math.sin(t * 2.4) * 0.08);
    particles.children.forEach((dot, index) => {
      dot.position.y += Math.sin(t + index) * 0.0008;
    });
    if (large) {
      const modeOffset = state.roomMode === "exam" ? 0.14 : state.roomMode === "revision" ? -0.08 : 0;
      keyLight.intensity = 2.1 + modeOffset + Math.sin(t * 1.5) * 0.08;
      coolLight.intensity = state.roomMode === "revision" ? 1.8 : 1.15;
    }
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  resize();
  requestAnimationFrame(animate);
}

renderStudyKit();
createStudyScene(document.querySelector("#studyScene"), false);
createStudyScene(document.querySelector("#roomScene"), true);
refreshIcons();
