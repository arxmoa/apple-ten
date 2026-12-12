(() => {
  'use strict';

  const Audio = window.AppleAudio;

  let deferredInstallPrompt = null;
  let waitingWorker = null;
  let wakeLockSentinel = null;
  let keepScreenAwake = false;
  let updateNotified = false;
  let onInstallAvailabilityChange = null;
  let onUpdateAvailableChange = null;
  let onNotifyMessage = null;

  function isStandaloneMode() {
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
      return true;
    }
    return Boolean(window.navigator && window.navigator.standalone);
  }

  function isIosSafari() {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isWebkit = /WebKit/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
    return isIos && isWebkit;
  }

  function notify(msg) {
    if (typeof onNotifyMessage === 'function') {
      onNotifyMessage(msg);
    }
  }

  function emitInstallState() {
    if (typeof onInstallAvailabilityChange === 'function') {
      onInstallAvailabilityChange({
        canPrompt: Boolean(deferredInstallPrompt),
        isIosGuide: !deferredInstallPrompt && isIosSafari() && !isStandaloneMode(),
        isInstalled: isStandaloneMode(),
      });
    }
  }

  function emitUpdateState() {
    if (typeof onUpdateAvailableChange === 'function') {
      onUpdateAvailableChange(Boolean(waitingWorker));
    }
  }

  async function requestWakeLock() {
    if (!keepScreenAwake) return;
    if (typeof navigator === 'undefined' || !navigator.wakeLock) return;
    if (wakeLockSentinel && !wakeLockSentinel.released) return;
    if (document.visibilityState !== 'visible') return;

    try {
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel.addEventListener('release', () => {
        wakeLockSentinel = null;
      });
    } catch {
      // Ignore Wake Lock rejections (e.g., low battery mode or unsupported policy)
    }
  }

  async function releaseWakeLock() {
    if (wakeLockSentinel) {
      try {
        await wakeLockSentinel.release();
      } catch {
        // ignore
      }
      wakeLockSentinel = null;
    }
  }

  function setGameplayAwake(active) {
    keepScreenAwake = Boolean(active);
    if (keepScreenAwake) {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }
  }

  async function promptInstall() {
    if (isStandaloneMode()) {
      notify('이미 앱으로 설치되어 실행 중이에요.');
      return false;
    }
    if (deferredInstallPrompt) {
      const promptEvent = deferredInstallPrompt;
      deferredInstallPrompt = null;
      emitInstallState();
      try {
        promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice && choice.outcome === 'accepted') {
          notify('홈 화면에 APPLE TEN을 추가했어요!');
          return true;
        }
      } catch {
        // ignore prompt errors
      }
      return false;
    }
    if (isIosSafari()) {
      notify('Safari 공유 버튼(□↑) → "홈 화면에 추가"를 눌러 설치하세요.');
      return false;
    }
    notify('브라우저 메뉴에서 "홈 화면에 추가" 또는 "앱 설치"를 선택하세요.');
    return false;
  }

  function applyPendingUpdate() {
    if (!waitingWorker) {
      window.location.reload();
      return;
    }
    try {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } catch {
      window.location.reload();
    }
  }

  function bindServiceWorker() {
    if (!('serviceWorker' in navigator)) return;

    let reloadedOnControllerChange = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloadedOnControllerChange) return;
      reloadedOnControllerChange = true;
      window.location.reload();
    });

    const registerSw = () => {
      navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .then((reg) => {
          if (reg.waiting) {
            waitingWorker = reg.waiting;
            emitUpdateState();
            if (!updateNotified) {
              updateNotified = true;
              notify('새 버전이 준비됐어요! 설치/업데이트 버튼으로 적용하세요.');
            }
          }

          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                waitingWorker = reg.waiting || installing;
                emitUpdateState();
                if (!updateNotified) {
                  updateNotified = true;
                  notify('새 버전이 다운로드됐어요! 다음 판 또는 업데이트 버튼으로 적용하세요.');
                }
              }
            });
          });
        })
        .catch(() => {
          // Offline or restricted origin; core app still runs standalone
        });
    };

    if (document.readyState === 'complete') {
      registerSw();
    } else {
      window.addEventListener('load', registerSw, { once: true });
    }
  }

  function init(hooks = {}) {
    onInstallAvailabilityChange = hooks.onInstallAvailabilityChange || null;
    onUpdateAvailableChange = hooks.onUpdateAvailableChange || null;
    onNotifyMessage = hooks.onNotifyMessage || null;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      emitInstallState();
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      emitInstallState();
      notify('APPLE TEN 설치가 완료되었어요.');
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (keepScreenAwake) {
          requestWakeLock();
        }
        if (Audio && typeof Audio.resumeIfNeeded === 'function') {
          Audio.resumeIfNeeded();
        }
      }
    });

    window.addEventListener('offline', () => {
      notify('오프라인 상태에서도 로컬 플레이·전적 저장이 계속 동작합니다.');
    });

    bindServiceWorker();
    emitInstallState();
    emitUpdateState();
  }

  window.ApplePWA = {
    init,
    isStandaloneMode,
    setGameplayAwake,
    promptInstall,
    applyPendingUpdate,
  };
})();
