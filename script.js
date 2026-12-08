const artwork = document.querySelector(".artwork");
const bottomArtwork = document.querySelector(".bottom-artwork");
const introScreen = document.querySelector(".intro-screen");
const introVideos = document.querySelectorAll(".intro-video");
const introCompass = document.querySelector(".intro-compass");
const backgroundAudio = document.querySelector(".background-audio");
const compassAnimation = document.querySelector(".compass-animation");
const hospitalDialogue = document.querySelector(".hospital-dialogue");
const hospitalDialogueFrame = document.querySelector(".hospital-dialogue-frame");
const pubEntranceTrigger = document.querySelector(".pub-entrance-trigger");
const pubAnimation = document.querySelector(".pub-animation");
const pubAnimationFrame = document.querySelector(".pub-animation-frame");
const compassTrigger = document.querySelector(".clock-trigger");
const glassesTrigger = document.querySelector(".glasses-trigger");
const sceneTrigger = document.querySelector(".scene-trigger");
const exitTrigger = document.querySelector(".exit-trigger");
const streetPathTrigger = document.querySelector(".street-path-trigger");
const streetExitTrigger = document.querySelector(".street-exit-trigger");
const hospitalStreetTrigger = document.querySelector(".hospital-street-trigger");
const hospitalPathTrigger = document.querySelector(".hospital-path-trigger");
const pathTrigger = document.querySelector(".path-trigger");

let activateVisionAfterAnimation = false;
let glassesPlaybackId = 0;
let reverseFrameId = 0;
let hospitalDialogueTimeout = 0;
let pubAnimationStartTimeout = 0;
let pubAnimationEndTimeout = 0;
let pubAnimationFadeTimeout = 0;
let pubAnimationRevealTimeout = 0;

let backgroundAudioStarted = false;
let waitingForAudioGesture = false;
const startBackgroundAudio = () => {
  if (!backgroundAudio || backgroundAudioStarted) return;

  backgroundAudio.loop = true;
  backgroundAudio.play().then(() => {
    backgroundAudioStarted = true;
  }).catch((error) => {
    if (error.name === "NotAllowedError") {
      if (waitingForAudioGesture) return;

      waitingForAudioGesture = true;
      console.warn("Background audio autoplay was blocked; it will retry after user interaction.");
      const resumeAudio = () => {
        waitingForAudioGesture = false;
        document.removeEventListener("pointerdown", resumeAudio);
        document.removeEventListener("keydown", resumeAudio);
        startBackgroundAudio();
      };
      document.addEventListener("pointerdown", resumeAudio, { once: true });
      document.addEventListener("keydown", resumeAudio, { once: true });
      return;
    }

    console.error("Could not play the background audio.", error);
  });
};

if (introScreen && introVideos.length) {
  const fadeDuration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900;

  const playIntro = (index) => {
    const video = introVideos[index];
    if (!video) {
      introScreen.classList.add("is-finished");
      startBackgroundAudio();
      return;
    }

    video.loop = true;
    let startHandled = false;
    const startTimeout = window.setTimeout(() => {
      if (startHandled) return;

      startHandled = true;
      console.error(`Intro animation ${index + 1} did not start in time.`);
      video.pause();
      playIntro(index + 1);
    }, 3000);

    video.play().then(() => {
      if (startHandled) {
        video.pause();
        return;
      }

      startHandled = true;
      window.clearTimeout(startTimeout);
      video.classList.add("is-visible");
      if (index === 1) introCompass?.classList.add("is-visible");
      window.setTimeout(() => {
        video.classList.remove("is-visible");
        if (index === 1) introCompass?.classList.add("is-fading-out");
        window.setTimeout(() => {
          if (index === 1) introCompass?.remove();
          video.pause();
          video.currentTime = 0;
          playIntro(index + 1);
        }, fadeDuration);
      }, 5000);
    }).catch((error) => {
      if (startHandled) return;

      startHandled = true;
      window.clearTimeout(startTimeout);
      console.error(`Could not play intro animation ${index + 1}.`, error);
      window.setTimeout(() => {
        video.pause();
        playIntro(index + 1);
      }, fadeDuration);
    });
  };

  playIntro(0);
}

const stopCompassAnimation = () => {
  if (!compassAnimation) return;

  compassAnimation.pause();
  compassAnimation.currentTime = 0;
  compassAnimation.classList.remove("is-visible");
  compassTrigger?.setAttribute("aria-pressed", "false");
};

const stopPubAnimation = () => {
  [pubAnimationStartTimeout, pubAnimationEndTimeout, pubAnimationFadeTimeout, pubAnimationRevealTimeout]
    .forEach((timeout) => {
      if (timeout) window.clearTimeout(timeout);
    });
  pubAnimationStartTimeout = 0;
  pubAnimationEndTimeout = 0;
  pubAnimationFadeTimeout = 0;
  pubAnimationRevealTimeout = 0;
  pubAnimation?.pause();
  if (pubAnimation) pubAnimation.loop = false;
  if (pubAnimation && Number.isFinite(pubAnimation.duration)) {
    pubAnimation.currentTime = 0;
  }
  pubAnimationFrame?.classList.remove("is-visible", "is-fading-out", "is-revealing");
  if (pubEntranceTrigger) pubEntranceTrigger.disabled = false;
};

if (pubEntranceTrigger && pubAnimation && pubAnimationFrame) {
  const pubFadeDuration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700;

  pubEntranceTrigger.addEventListener("click", () => {
    if (
      !document.body.classList.contains("scene-rest") ||
      document.body.classList.contains("scene-changing")
    ) {
      return;
    }

    pubEntranceTrigger.disabled = true;
    pubAnimation.currentTime = 0;
    pubAnimation.loop = true;
    pubAnimationFrame.classList.remove("is-fading-out", "is-revealing");
    pubAnimationFrame.classList.add("is-visible");
    pubAnimationStartTimeout = window.setTimeout(() => {
      console.error("The pub entrance animation did not start in time.");
      stopPubAnimation();
    }, 3000);

    pubAnimation.play().then(() => {
      if (!pubAnimationFrame.classList.contains("is-visible")) {
        pubAnimation.pause();
        return;
      }
      window.clearTimeout(pubAnimationStartTimeout);
      pubAnimationStartTimeout = 0;
      pubAnimationEndTimeout = window.setTimeout(() => {
        pubAnimationEndTimeout = 0;
        pubAnimationFrame.classList.add("is-fading-out");
        pubAnimationFadeTimeout = window.setTimeout(() => {
          pubAnimationFadeTimeout = 0;
          pubAnimation.pause();
          pubAnimation.currentTime = 0;
          pubAnimation.loop = false;
          pubAnimationFrame.classList.add("is-revealing");
          pubAnimationRevealTimeout = window.setTimeout(stopPubAnimation, pubFadeDuration);
        }, pubFadeDuration);
      }, 3000);
    }).catch((error) => {
      if (!pubAnimationFrame.classList.contains("is-visible")) return;

      console.error("Could not play the pub entrance animation.", error);
      stopPubAnimation();
    });
  });
}

const stopReversePlayback = () => {
  if (reverseFrameId) cancelAnimationFrame(reverseFrameId);
  reverseFrameId = 0;
};

const playVideoInReverse = (playbackId) => {
  stopReversePlayback();
  artwork.pause();

  const startReverse = () => {
    if (playbackId !== glassesPlaybackId || !Number.isFinite(artwork.duration)) return;

    let reverseTime = artwork.currentTime;
    if (reverseTime <= 0.01) reverseTime = artwork.duration;
    artwork.currentTime = reverseTime;

    let previousTimestamp;
    const stepBackward = (timestamp) => {
      if (playbackId !== glassesPlaybackId) return;
      if (previousTimestamp === undefined) previousTimestamp = timestamp;

      reverseTime = Math.max(0, reverseTime - (timestamp - previousTimestamp) / 1000);
      previousTimestamp = timestamp;
      artwork.currentTime = reverseTime;

      if (reverseTime === 0) {
        reverseFrameId = 0;
        artwork.pause();
        artwork.currentTime = 0;
        artwork.classList.remove("is-playing");
        return;
      }

      reverseFrameId = requestAnimationFrame(stepBackward);
    };

    reverseFrameId = requestAnimationFrame(stepBackward);
  };

  if (Number.isFinite(artwork.duration)) {
    startReverse();
  } else {
    artwork.addEventListener("loadedmetadata", startReverse, { once: true });
  }
};

artwork?.classList.remove("is-entering");
artwork?.classList.remove("is-playing");

const replayAnimation = (target) => {
  if (target.tagName === "VIDEO") {
    target.classList.remove("is-entering");
    target.classList.add("is-playing");
    return;
  }

  target.classList.remove("is-entering");
  void target.offsetWidth;
  target.classList.add("is-entering");
};

if (artwork && glassesTrigger) {
  artwork.addEventListener("animationend", (event) => {
    if (artwork.tagName === "VIDEO") return;
    if (event.animationName !== "artwork-reveal" || !activateVisionAfterAnimation) return;

    activateVisionAfterAnimation = false;
    document.body.classList.add("vision-activated");
  });

  if (artwork.tagName === "VIDEO") {
    artwork.addEventListener("ended", () => {
      artwork.classList.remove("is-playing");
      if (!activateVisionAfterAnimation) return;

      activateVisionAfterAnimation = false;
      document.body.classList.add("vision-activated");
    });
  }

  glassesTrigger.addEventListener("click", () => {
    const canActivateVision = !document.body.classList.contains("scene-changing");
    const isVisionActive =
      document.body.classList.contains("vision-activated") || activateVisionAfterAnimation;

    activateVisionAfterAnimation = canActivateVision && !isVisionActive;
    if (!activateVisionAfterAnimation) {
      document.body.classList.remove("vision-activated");
    }

    replayAnimation(artwork);

    if (artwork.tagName === "VIDEO") {
      const playbackId = ++glassesPlaybackId;
      if (isVisionActive) {
        playVideoInReverse(playbackId);
      } else {
        stopReversePlayback();
        artwork.pause();
        artwork.playbackRate = 1;
        artwork.currentTime = 0;
        artwork.play().catch((error) => {
          if (playbackId !== glassesPlaybackId) return;

          console.error("Could not play the glasses animation video.", error);
          artwork.classList.remove("is-playing");
          if (!activateVisionAfterAnimation) return;

          activateVisionAfterAnimation = false;
          document.body.classList.add("vision-activated");
        });
      }
    }

    if (
      activateVisionAfterAnimation &&
      artwork.tagName !== "VIDEO" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      activateVisionAfterAnimation = false;
      artwork.classList.remove("is-playing");
      document.body.classList.add("vision-activated");
    }
  });
}

if (bottomArtwork) {
  const updateBottomArtwork = (event) => {
    const inBottomSection = event.clientY >= window.innerHeight * 0.75;
    bottomArtwork.classList.toggle("is-visible", inBottomSection);
  };

  window.addEventListener("pointermove", updateBottomArtwork);
  window.addEventListener("pointerleave", () => {
    bottomArtwork.classList.remove("is-visible");
  });
}

if (compassAnimation && compassTrigger) {
  compassAnimation.loop = true;

  compassTrigger.addEventListener("click", () => {
    const shouldPlay = !compassAnimation.classList.contains("is-visible");
    compassAnimation.classList.toggle("is-visible", shouldPlay);
    compassTrigger.setAttribute("aria-pressed", String(shouldPlay));

    if (!shouldPlay) {
      compassAnimation.pause();
      compassAnimation.currentTime = 0;
      return;
    }

    compassAnimation.currentTime = 0;
    compassAnimation.play().catch((error) => {
      if (!compassAnimation.classList.contains("is-visible")) return;

      console.error("Could not play the compass animation video.", error);
      stopCompassAnimation();
    });
  });
}

const stopHospitalDialogue = () => {
  if (hospitalDialogueTimeout) {
    window.clearTimeout(hospitalDialogueTimeout);
    hospitalDialogueTimeout = 0;
  }
  hospitalDialogue?.pause();
  if (hospitalDialogue) {
    hospitalDialogue.controls = false;
    hospitalDialogue.loop = false;
  }
  hospitalDialogueFrame?.classList.remove("is-visible");
};

const transitionScene = (updateScene) => {
  if (document.body.classList.contains("scene-changing")) return;

  stopPubAnimation();
  stopCompassAnimation();
  stopHospitalDialogue();
  activateVisionAfterAnimation = false;
  document.body.classList.remove("vision-activated");
  if (artwork?.tagName === "VIDEO") {
    glassesPlaybackId += 1;
    stopReversePlayback();
    artwork.classList.remove("is-playing");
    artwork.pause();
    artwork.currentTime = 0;
  }
  document.body.classList.add("scene-changing");
  const fadeDuration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700;
  window.setTimeout(() => {
    updateScene();
    document.body.classList.remove("scene-changing");
  }, fadeDuration);
};

if (sceneTrigger) {
  sceneTrigger.addEventListener("click", () => {
    transitionScene(() => document.body.classList.add("scene-rest"));
  });
}

if (exitTrigger) {
  exitTrigger.addEventListener("click", () => {
    transitionScene(() => document.body.classList.add("scene-street"));
  });
}

if (streetPathTrigger) {
  streetPathTrigger.addEventListener("click", () => {
    transitionScene(() => document.body.classList.remove("scene-street"));
  });
}

if (streetExitTrigger) {
  streetExitTrigger.addEventListener("click", () => {
    transitionScene(() => {
      document.body.classList.remove("scene-street");
      document.body.classList.add("scene-hospital");
    });
  });
}

if (hospitalStreetTrigger) {
  hospitalStreetTrigger.addEventListener("click", () => {
    transitionScene(() => {
      document.body.classList.remove("scene-hospital");
      document.body.classList.add("scene-street");
    });
  });
}

if (hospitalPathTrigger) {
  hospitalPathTrigger.addEventListener("click", () => {
    transitionScene(() => {
      document.body.classList.remove("scene-hospital");
      document.body.classList.add("scene-hospital-building");
      if (!hospitalDialogue) return;

      hospitalDialogue.currentTime = 0;
      hospitalDialogue.loop = true;
      hospitalDialogueFrame?.classList.add("is-visible");
      hospitalDialogue.play().catch((error) => {
        if (!document.body.classList.contains("scene-hospital-building")) return;

        console.error("Could not play the hospital dialogue video.", error);
        hospitalDialogue.controls = true;
      });

      hospitalDialogueTimeout = window.setTimeout(() => {
        hospitalDialogueTimeout = 0;
        if (!document.body.classList.contains("scene-hospital-building")) return;
        transitionScene(() => {
          document.body.classList.remove("scene-hospital-building");
          document.body.classList.add("scene-hospital");
        });
      }, 4000);
    });
  });
}

if (pathTrigger) {
  pathTrigger.addEventListener("click", () => {
    transitionScene(() => document.body.classList.remove("scene-rest"));
  });
}
