import { describe, expect, test } from "bun:test";
import { dateBriefSchema, dateIdeaDraft, parseDateIdeas } from "../src/lib/date-idea-rules";

const brief = { budget: 500, minutes: 120, interests: "Vaření", location: "", setting: "home" as const };
const idea = { title: "Společné vaření", description: "Připravte večeři pro dva.", steps: ["Vyberte recept.", "Uvařte spolu."], estimatedCost: 200, minutes: 60 };
const output = (patch = {}) => JSON.stringify({ ideas: [idea, idea, { ...idea, ...patch }] });

describe("date planner explicit preferences and plan drafts", () => {
  test("accepts a free date and rejects missing interests or invalid time and budget", () => {
    expect(dateBriefSchema.parse({ ...brief, budget: 0 }).budget).toBe(0);
    for (const patch of [{ budget: -1 }, { budget: 1.5 }, { minutes: 29 }, { minutes: 721 }, { interests: " " }, { location: "x".repeat(101) }, { privateChat: "do not send" }]) {
      expect(dateBriefSchema.safeParse({ ...brief, ...patch }).success).toBe(false);
    }
  });
  test("accepts three suggestions within the total budget and time", () => {
    expect(parseDateIdeas(output(), brief)).toHaveLength(3);
  });
  test("rejects suggestions exceeding the budget for two", () => {
    expect(() => parseDateIdeas(output({ estimatedCost: 501 }), brief)).toThrow();
    expect(() => parseDateIdeas(output(), { ...brief, budget: 0 })).toThrow();
  });
  test("rejects suggestions exceeding available time", () => {
    expect(() => parseDateIdeas(output({ minutes: 121 }), brief)).toThrow();
  });
  test("rejects incomplete or malformed model output", () => {
    for (const text of ["not json", JSON.stringify({ ideas: [idea] }), output({ steps: [] }), output({ title: "" })]) {
      expect(() => parseDateIdeas(text, brief)).toThrow();
    }
  });
  test("choosing creates only editable title and notes, never a saved date or visibility", () => {
    const draft = dateIdeaDraft(idea);
    expect(Object.keys(draft).sort()).toEqual(["notes", "title"]);
    expect(draft.title).toBe(idea.title);
    expect(draft.notes).toContain("1. Vyberte recept.");
    expect(draft.notes).toContain("200 Kč · 60 minut");
  });
});