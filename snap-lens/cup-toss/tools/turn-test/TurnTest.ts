// TurnTest.ts — a small trial of Turn Based, before the lens itself. Each tap plays one whole turn by itself and sends it.
// Inspector: Turns = the object's Turn Based component. Label = a Screen Text.
import { Match, opening, PLAYING } from "./Rules";
import { Turns } from "./Turns";

@component
export class TurnTest extends BaseScriptComponent {
  @input("Component.ScriptComponent")
  @allowUndefined
  @hint("مكوّن Turn Based")
  turns: ScriptComponent;

  @input
  @hint("Screen Text")
  label: Text;

  private match = new Match();
  private link: Turns;
  private lines: string[] = [];
  private state: "wait" | "play" | "sent" = "wait";
  private at = 0;

  onAwake() {
    this.link = new Turns(this.turns, (d) => {
      this.say("START count " + this.link.count + "  data " + (d ? "OK" : "none"));
      if (d) {
        this.match = Match.from(d);
        this.say("GOT " + JSON.stringify(d));
        this.say("REPLAY " + this.match.replay().map((r) => r.landing.kind).join(" "));
      }
      this.state = "play";
    }, () => this.say("TURN END"), (why) => this.say("FAIL " + why));
    this.createEvent("OnStartEvent").bind(() => { this.say("OPEN"); this.link.listen(); });
    this.createEvent("TapEvent").bind(() => this.tap());
    this.createEvent("UpdateEvent").bind(() => { this.label.text = this.lines.join("\n") + "\n\n" + this.state + "  t " + getTime().toFixed(0); });
  }

  private say(s: string) {
    s = getTime().toFixed(1) + "  " + s;
    print("TurnTest " + s);
    this.lines = [...this.lines, s].slice(-14);
  }

  private tap() {
    if (getTime() - this.at < 1) return;
    this.at = getTime();
    const m = this.match;
    if (this.state === "wait") return this.say("TAP, but no START yet");
    if (this.state === "play") {
      if (m.result !== PLAYING) return this.say("THE MATCH IS OVER " + m.result);
      m.begin();
      while (!m.turnDone) { const pot = [0, 1, 2, 3, 4, 5].filter((i) => (m.left[m.turn] >> i) & 1)[0]; m.toss(opening(pot)); }
      m.end();
    }
    this.say((this.state === "sent" ? "SEND AGAIN " : "SEND ") + JSON.stringify(m.data));
    this.state = "sent";
    this.link.send(m.data, m.result !== PLAYING);
  }
}
