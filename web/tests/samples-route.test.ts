import { describe, expect, it } from "vitest";
import { GET } from "@/app/samples/[id]/route";

describe("/samples/[id]", () => {
  it("несуществующий пример — 404, в том числе имена свойств объекта", async () => {
    for (const id of ["nope", "constructor", "toString", "__proto__"]) {
      const res = await GET(new Request("http://x/samples/" + id), { params: Promise.resolve({ id }) });
      expect(res.status, id).toBe(404);
    }
  });
});
