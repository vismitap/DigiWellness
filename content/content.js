(() => {
  // Prevent duplicate initialization of the content script.
  if (window.__digiWellnessContentLoaded) return;
  window.__digiWellnessContentLoaded = true;

  // Eye exercise suggestions.
  const eyeExercises = [
    "Move your eyes gently up and down.",
    "Move your eyes slowly from left to right.",
    "Move your eyes in a clockwise direction.",
    "Move your eyes in an anti-clockwise direction.",
    "Close your eyes and relax.",
    "Focus on a distant object.",
    "Blink your eyes gently.",
    "Look at a far-away object, then look back at your screen.",
  ];

  // Activity configuration.
  const activityDetails = {
    EYE: {
      title: "Time to relax your eyes!",
      description: "",
      duration: 20,
      symbol: "👀",
    },
    WATER: {
      title: "A little hydration break!",
      description: "Take a few sips of water. Your body will thank you!",
      duration: 30,
      symbol: "💧",
    },
    MOVE: {
      title: "Time to get moving!",
      description: "Stand up, stretch your shoulders and take a little walk.",
      duration: 60,
      symbol: "🧘",
    },
  };

  function startReminder(activity) {
    const details = activityDetails[activity];

    if (!details) {
      console.warn("Unknown DigiWellness activity:", activity);
      return;
    }

    // Prevent duplicate overlays.
    const existing = document.getElementById("digiWellness-overlay-host");

    if (existing) {
      console.warn("DigiWellness overlay already exists.");
      return;
    }

    // Create overlay host.
    const host = document.createElement("div");
    host.id = "digiWellness-overlay-host";

    Object.assign(host.style, {
      position: "fixed",
      inset: "0",
      zIndex: "2147483647",
    });

    const shadow = host.attachShadow({ mode: "open" });

    // Choose a random eye exercise.
    const description =
      activity === "EYE"
        ? eyeExercises[Math.floor(Math.random() * eyeExercises.length)]
        : details.description;

    // Overlay HTML and styles.
    shadow.innerHTML = `
      <style>
        * {
          box-sizing: border-box;
        }

        .backdrop {
          position: fixed;
          inset: 0;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 20px;
          overflow: hidden;
          background: rgba(0, 0, 0, 0.75);
          color: white;
          font-family: Arial, sans-serif;
          clip-path: circle(0% at 100% 0%);
          animation: reveal 1s ease-out forwards;
        }

        @keyframes reveal {
          to {
            clip-path: circle(150% at 100% 0%);
          }
        }

        .card {
          position: relative;
          z-index: 2;
          width: min(100%, 520px);
          padding: 42px 28px;
          border: 1px solid rgba(255,255,255,0.2);
          border-radius: 24px;
          background: rgba(30, 30, 40, 0.97);
          box-shadow: 0 20px 70px rgba(0,0,0,0.45);
          text-align: center;
          animation: appear 0.7s 0.35s both;
        }

        @keyframes appear {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.95);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .symbol {
          font-size: 48px;
          margin-bottom: 15px;
        }

        h1 {
          font-size: clamp(25px, 5vw, 36px);
          line-height: 1.25;
          margin: 0 0 20px;
          color: white;
        }

        .description {
          font-size: 20px;
          line-height: 1.6;
          color: #f5f1e8;
          min-height: 55px;
        }

        .counter {
          font-size: 76px;
          font-weight: bold;
          color: rgb(250, 231, 58);
          margin: 15px 0 5px;
          font-variant-numeric: tabular-nums;
        }

        .subtitle {
          color: #c9c9d2;
          font-size: 12px;
          letter-spacing: 2px;
        }

        .sparkle {
          position: absolute;
          z-index: 1;
          color: #ffe58a;
          animation: twinkle 2s ease-in-out infinite;
          pointer-events: none;
          font-size: 28px;
        }

        .sparkle:nth-child(1) {
          top: 15%;
          left: 15%;
        }

        .sparkle:nth-child(2) {
          top: 25%;
          right: 15%;
          animation-delay: 0.5s;
        }

        .sparkle:nth-child(3) {
          bottom: 15%;
          left: 20%;
          animation-delay: 1s;
        }

        .sparkle:nth-child(4) {
          bottom: 20%;
          right: 20%;
          animation-delay: 0.8s;
        }

        @keyframes twinkle {
          0%, 100% {
            opacity: 0.3;
            transform: scale(0.7);
          }

          50% {
            opacity: 1;
            transform: scale(1.3);
          }
        }

        .actions {
          display: flex;
          justify-content: center;
          gap: 14px;
          margin-top: 22px;
          flex-wrap: wrap;
        }

        .actions button {
          min-width: 115px;
          padding: 12px 24px;
          border-radius: 30px;
          font-size: 15px;
          cursor: pointer;
          color: white;
        }

        .done {
          background: #218653;
          border: 1px solid #218653;
        }

        .done:hover {
          background: #176b40;
        }

        .skip {
          background: transparent;
          border: 1px solid rgba(255,255,255,0.4);
        }

        .skip:hover {
          background: rgba(255,255,255,0.15);
        }

        .actions button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .feedback {
          color: #F5D477;
          font-size: 14px;
          margin-top: 14px;
          min-height: 18px;
        }

        .backdrop.exiting {
          animation: exit 0.6s ease-in forwards;
        }

        @keyframes exit {
          to {
            opacity: 0;
          }
        }

        @media (max-width: 480px) {
          .card {
            padding: 30px 18px;
          }

          .description {
            font-size: 17px;
          }

          .counter {
            font-size: 60px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .backdrop,
          .card,
          .sparkle {
            animation: none !important;
          }

          .backdrop {
            clip-path: none;
          }
        }
      </style>

      <div class="backdrop">
        <span class="sparkle">✦</span>
        <span class="sparkle">✧</span>
        <span class="sparkle">✦</span>
        <span class="sparkle">✧</span>

        <section class="card">
          <div class="symbol"></div>
          <h1></h1>
          <p class="description"></p>

          <div class="counter"></div>
          <div class="subtitle">SECONDS REMAINING</div>

          <div class="actions">
            <button class="done" type="button">✓ Done</button>
            <button class="skip" type="button">Skip</button>
          </div>

          <p class="feedback" aria-live="polite"></p>
        </section>
      </div>
    `;

    document.documentElement.appendChild(host);

    // Get references to overlay elements.
    const backdrop = shadow.querySelector(".backdrop");
    const counter = shadow.querySelector(".counter");
    const doneButton = shadow.querySelector(".done");
    const skipButton = shadow.querySelector(".skip");
    const feedback = shadow.querySelector(".feedback");
    const subtitle = shadow.querySelector(".subtitle");

    const symbol = shadow.querySelector(".symbol");
    const heading = shadow.querySelector("h1");
    const descriptionElement = shadow.querySelector(".description");

    // Populate activity details.
    symbol.textContent = details.symbol;
    heading.textContent = details.title;
    descriptionElement.textContent = description;

    // Initialize countdown.
    let secondsRemaining = details.duration;
    let countdown;
    let finished = false;

    counter.textContent = secondsRemaining;

    // Complete or skip the break.
    function finishReminder(outcome) {
      if (finished) return;

      finished = true;

      clearInterval(countdown);

      doneButton.disabled = true;
      skipButton.disabled = true;

      feedback.textContent =
        outcome === "completed"
          ? "Great job! Break completed."
          : "Break skipped.";

      backdrop.classList.add("exiting");

      setTimeout(() => {
        host.remove();

        chrome.runtime
          .sendMessage({
            type: "DIGIWELLNESS_BREAK_RECORDED",
            activity,
            outcome,
            durationSeconds: details.duration,
          })
          .then((response) => {
            if (!response?.success) {
              console.warn("DigiWellness could not confirm break recording.");
            }
          })
          .catch((error) => {
            console.warn("Could not record break:", error);
          });
      }, 600);
    }

    // Button events.
    doneButton.addEventListener("click", () => {
      finishReminder("completed");
    });

    skipButton.addEventListener("click", () => {
      finishReminder("skipped");
    });

    // Countdown.
    countdown = setInterval(() => {
      if (secondsRemaining > 0) {
        secondsRemaining--;
        counter.textContent = secondsRemaining;
      }

      if (secondsRemaining === 0) {
        clearInterval(countdown);

        subtitle.textContent = "BREAK TIMER FINISHED";
        feedback.textContent = "Have you finished your break? Mark it Done!";
      }
    }, 1000);
  }

  // Listen for messages from the service worker.
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "START_REMINDER") {
      startReminder(message.activity);
    }

    if (message.type === "CLOSE_REMINDER") {
      const host = document.getElementById("digiWellness-overlay-host");

      if (host) {
        host.remove();
      }

      console.log("Reminder closed automatically.");
    }
  });

  console.log("DigiWellness content script initialized.");
})();
