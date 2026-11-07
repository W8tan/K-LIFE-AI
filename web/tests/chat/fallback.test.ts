import { describe, expect, it } from "vitest";
import { fallbackAnswer } from "@/lib/chat/fallback";
import { sampleTopics } from "./helpers";

describe("fallbackAnswer", () => {
  it("finds a topic from a Korean word with a particle", () => {
    const result = fallbackAnswer("월세는 얼마예요?", "ko", sampleTopics("ko"));
    expect(result.sources[0].slug).toBe("housing-rent");
  });

  it("finds a topic from a Korean compound without spaces", () => {
    expect(fallbackAnswer("알바하고싶어요", "ko", sampleTopics("ko")).sources[0].slug).toBe("part-time-work");
  });

  it("finds a topic from a Russian question, ignoring case", () => {
    const result = fallbackAnswer("Можно ли ПОДРАБАТЫВАТЬ на D-2?", "ru", sampleTopics("ru"));
    expect(result.sources[0].slug).toBe("part-time-work");
    expect(result.answer).toContain(result.sources[0].title);
  });

  it("returns at most 2 topics, best match first", () => {
    const result = fallbackAnswer("rent deposit housing and part-time work insurance", "en", sampleTopics("en"));
    expect(result.sources).toHaveLength(2);
    expect(result.sources[0].slug).toBe("housing-rent");
  });

  it("suggests 1345 when nothing matches", () => {
    const result = fallbackAnswer("как варить борщ", "ru", sampleTopics("ru"));
    expect(result.sources).toEqual([]);
    expect(result.answer).toContain("1345");
  });

  it("answers in the user's language", () => {
    expect(fallbackAnswer("borscht recipe", "en", sampleTopics("en")).answer).toContain("Immigration Contact Center");
    expect(fallbackAnswer("요리", "ko", sampleTopics("ko")).answer).toContain("외국인종합안내센터");
  });
});
