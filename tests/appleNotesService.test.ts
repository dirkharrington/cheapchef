import { describe, expect, it, vi } from "vitest";
import {
  createAppleNote,
  isAppleNotesSupported
} from "../server/services/appleNotesService.js";

describe("appleNotesService", () => {
  it("detects darwin platform cleanly", () => {
    expect(isAppleNotesSupported("darwin")).toBe(true);
    expect(isAppleNotesSupported("linux")).toBe(false);
    expect(isAppleNotesSupported("win32")).toBe(false);
  });

  it("passes title and htmlBody via osascript argv without shell interpolation", async () => {
    const mockExecFile = vi.fn(async () => ({ stdout: "", stderr: "" }));

    await createAppleNote(
      'Publix "BOGO" List',
      "<h1>Shopping List</h1><ul><li>Chicken</li></ul>",
      {
        platform: "darwin",
        execFileImpl: mockExecFile
      }
    );

    expect(mockExecFile).toHaveBeenCalledTimes(1);
    const [file, args, opts] = mockExecFile.mock.calls[0] as unknown as [
      string,
      string[],
      { timeout: number }
    ];
    expect(file).toBe("osascript");
    expect(args[0]).toBe("-e");
    expect(args[1]).toContain('tell application "Notes"');
    expect(args[2]).toBe('Publix "BOGO" List');
    expect(args[3]).toBe("<h1>Shopping List</h1><ul><li>Chicken</li></ul>");
    expect(opts.timeout).toBe(10000);
  });

  it("rejects on non-macOS platforms", async () => {
    await expect(
      createAppleNote("List", "<p>Hi</p>", { platform: "linux" })
    ).rejects.toThrow("macOS");
  });
});
