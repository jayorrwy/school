const NEWSROUND_AUTH_KEY = "newsround_teacher_auth";

export function isNewsroundTeacherAuthed() {
  try {
    return window.sessionStorage.getItem(NEWSROUND_AUTH_KEY) === "yes";
  } catch {
    return false;
  }
}

export function setNewsroundTeacherAuthed(value: boolean) {
  try {
    if (value) window.sessionStorage.setItem(NEWSROUND_AUTH_KEY, "yes");
    else window.sessionStorage.removeItem(NEWSROUND_AUTH_KEY);
  } catch {}
}
