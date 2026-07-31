import React, { useContext, useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, X } from 'lucide-react';
import { TutorialContext } from '../context/TutorialContext';

const PADDING = 12;
const CARD_WIDTH = 380;
const CARD_HEIGHT = 260;

function useSpotlight(target, active) {
  const [rect, setRect] = useState(null);

  const measure = useCallback(() => {
    if (!target || !active) { setRect(null); return; }
    const el = document.querySelector(`[data-tutorial="${target}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      setTimeout(() => {
        const r = el.getBoundingClientRect();
        setRect({ left: r.left, top: r.top, width: r.width, height: r.height });
      }, 350);
    } else {
      setRect(null);
    }
  }, [target, active]);

  useEffect(() => {
    const timer = setTimeout(measure, 400);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [measure]);

  return rect;
}

function getCardPosition(spotlight) {
  if (!spotlight) {
    return { position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const spBottom = spotlight.top + spotlight.height + PADDING;
  const spTop = spotlight.top - PADDING;
  const spRight = spotlight.left + spotlight.width + PADDING;

  if (spBottom + CARD_HEIGHT + 20 < vh) {
    const left = Math.min(Math.max(spotlight.left + spotlight.width / 2 - CARD_WIDTH / 2, 16), vw - CARD_WIDTH - 16);
    return { position: 'fixed', top: spBottom + 16, left, transform: 'none' };
  }
  if (spTop - CARD_HEIGHT - 20 > 0) {
    const left = Math.min(Math.max(spotlight.left + spotlight.width / 2 - CARD_WIDTH / 2, 16), vw - CARD_WIDTH - 16);
    return { position: 'fixed', top: spTop - CARD_HEIGHT - 16, left, transform: 'none' };
  }
  if (spRight + CARD_WIDTH + 20 < vw) {
    const top = Math.min(Math.max(spotlight.top + spotlight.height / 2 - CARD_HEIGHT / 2, 16), vh - CARD_HEIGHT - 16);
    return { position: 'fixed', top, left: spRight + 16, transform: 'none' };
  }

  return { position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
}

export default function TutorialOverlay() {
  const { active, currentStep, stepIndex, steps, nextStep, prevStep, skipTutorial } = useContext(TutorialContext);
  const navigate = useNavigate();

  // ✅ Navigate on every step change — stepIndex as dep guarantees it fires
  useEffect(() => {
    if (!active || !currentStep?.page) return;
    console.log('[Tutorial] navigating to', currentStep.page);
    navigate(currentStep.page);
  }, [stepIndex, active]);

  const spotlight = useSpotlight(currentStep?.target, active);

  if (!active || !currentStep) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const cardStyle = getCardPosition(spotlight);
  const sl = spotlight;

  return (
    <div className="fixed inset-0" style={{ zIndex: 9990, pointerEvents: 'none' }}>
      <svg
        width="100%"
        height="100%"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        aria-hidden="true"
      >
        {sl ? (
          <>
            <defs>
              <mask id="tut-mask">
                <rect width="100%" height="100%" fill="white" />
                <rect
                  x={sl.left - PADDING}
                  y={sl.top - PADDING}
                  width={sl.width + PADDING * 2}
                  height={sl.height + PADDING * 2}
                  rx="10"
                  fill="black"
                />
              </mask>
            </defs>
            <rect width="100%" height="100%" fill="rgba(0,0,0,0.65)" mask="url(#tut-mask)" />
            <rect
              x={sl.left - PADDING}
              y={sl.top - PADDING}
              width={sl.width + PADDING * 2}
              height={sl.height + PADDING * 2}
              rx="10"
              fill="none"
              stroke="oklch(var(--p, 0.7 0.2 240))"
              strokeWidth="2.5"
              strokeDasharray="10 5"
              opacity="0.9"
            >
              <animate attributeName="stroke-dashoffset" values="0;-30" dur="1s" repeatCount="indefinite" />
            </rect>
          </>
        ) : (
          <rect width="100%" height="100%" fill="rgba(0,0,0,0.60)" />
        )}
      </svg>

      <div
        style={{ ...cardStyle, width: CARD_WIDTH, pointerEvents: 'auto', zIndex: 9995 }}
        className="bg-base-100 rounded-3xl shadow-2xl p-7 border border-base-200"
        role="dialog"
        aria-modal="true"
        aria-label={currentStep.title}
      >
        {!isLast && (
          <button
            onClick={skipTutorial}
            className="absolute top-4 right-4 btn btn-ghost btn-xs text-base-content/40 hover:text-base-content gap-1"
          >
            <X size={12} /> Ignorer
          </button>
        )}

        <div className="text-center mb-5">
          <div className="text-5xl mb-4 select-none" aria-hidden="true">{currentStep.icon}</div>
          <h2 className="text-lg font-black mb-2 text-base-content">{currentStep.title}</h2>
          <p className="text-sm text-base-content/60 leading-relaxed">{currentStep.description}</p>
        </div>

        <div className="flex justify-center gap-1.5 mb-5">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === stepIndex ? 'w-6 bg-primary' : i < stepIndex ? 'w-1.5 bg-primary/40' : 'w-1.5 bg-base-300'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between">
          <button
            onClick={prevStep}
            disabled={isFirst}
            className="btn btn-ghost btn-sm gap-1 disabled:invisible"
          >
            <ChevronLeft size={15} /> Précédent
          </button>

          <span className="text-xs font-black opacity-30 tabular-nums">
            {stepIndex + 1} / {steps.length}
          </span>

          <button
            onClick={isLast ? skipTutorial : nextStep}
            className="btn btn-primary btn-sm gap-1"
          >
            {isLast ? 'Terminer' : 'Suivant'}
            {!isLast && <ChevronRight size={15} />}
          </button>
        </div>
      </div>
    </div>
  );
}