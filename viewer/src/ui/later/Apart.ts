import { Component, createElement, type ReactNode } from "react";
import { Meanwhile } from "./later.ts";

interface Props { /** Its parts are wanted; from then on they stay drawn, so a dialog can close in its own time. */ when: unknown; /** Until they are in, and if they fail. */ fallback?: ReactNode; onFail?: () => void; children: ReactNode }

/** Keeps parts that come later (later.ts) apart from the rest of the overlay: nothing else waits for them, or goes down with one that fails. Wanted anew after that, it tries again. */
export class Apart extends Component<Props, { drawn: boolean; failed: boolean }> {
  state = { drawn: false, failed: false };
  static getDerivedStateFromError = () => ({ drawn: false, failed: true });
  static getDerivedStateFromProps = ({ when }: Props, { failed }: { failed: boolean }) => (failed ? (when ? null : { failed: false }) : when ? { drawn: true } : null);
  componentDidCatch(e: unknown) {
    console.warn("a part of the overlay did not open", e);
    this.props.onFail?.();
  }
  render() {
    const { fallback = null, children } = this.props;
    return this.state.drawn ? createElement(Meanwhile, { value: fallback }, children) : fallback;
  }
}
