import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const CREATE_NOTE_SCRIPT = `
on run argv
  set noteTitle to item 1 of argv
  set noteBody to item 2 of argv
  tell application "Notes"
    tell default account
      make new note at default folder with properties {name:noteTitle, body:noteBody}
    end tell
  end tell
end run
`.trim();

export type ExecFileFn = (
  file: string,
  args: string[],
  options: { timeout: number }
) => Promise<{ stdout: string; stderr: string }>;

export function isAppleNotesSupported(platform: NodeJS.Platform = process.platform): boolean {
  return platform === "darwin";
}

export async function createAppleNote(
  title: string,
  htmlBody: string,
  options: {
    platform?: NodeJS.Platform;
    execFileImpl?: ExecFileFn;
  } = {}
): Promise<void> {
  const platform = options.platform ?? process.platform;
  if (!isAppleNotesSupported(platform)) {
    throw new Error("Direct Apple Notes creation is only available when running locally on macOS.");
  }

  const runner: ExecFileFn =
    options.execFileImpl ??
    ((file, args, opts) => execFileAsync(file, args, opts));

  await runner("osascript", ["-e", CREATE_NOTE_SCRIPT, title, htmlBody], {
    timeout: 10000
  });
}
