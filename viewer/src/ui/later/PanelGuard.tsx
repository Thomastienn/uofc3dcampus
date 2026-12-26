import { Component, type ReactNode } from "react";
import { Header } from "../Header";

interface Props { /** What is open: a change draws the panel again. */ of: readonly unknown[]; onClose: () => void; children: ReactNode }

/** Keeps a panel that throws from taking search, the floors and the map's controls down with it. */
export class PanelGuard extends Component<Props, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidUpdate(was: Props) {
    if (this.state.failed && this.props.of.some((v, i) => v !== was.of[i])) this.setState({ failed: false });
  }
  render() {
    return this.state.failed ? <Header title="This card did not open" sub="Close it and try again." onClose={this.props.onClose} /> : this.props.children;
  }
}
