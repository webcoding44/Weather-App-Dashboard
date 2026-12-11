import { useLayoutEffect, type RefObject } from "react";
import gsap from "gsap";
import { useApp } from "../context/AppContext";

/** Staggered entrance for every [data-anim] element inside the ref (runs on mount). */
export function usePageAnim(ref: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  const { settings } = useApp();
  useLayoutEffect(() => {
    if (!settings.animations || !ref.current) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-anim]", {
        y: 26,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
        stagger: 0.07,
        clearProps: "transform,opacity",
      });
    }, ref);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Click-outside helper */
import { useEffect } from "react";
export function useClickOutside(ref: RefObject<HTMLElement | null>, onOut: () => void, active = true) {
  useEffect(() => {
    if (!active) return;
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOut();
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [ref, onOut, active]);
}
