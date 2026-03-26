const READING_AUTH_KEY = "readinghub.teacher.authed";

export function isReadingTeacherAuthed() {
  return localStorage.getItem(READING_AUTH_KEY) === "1";
}

export function setReadingTeacherAuthed(value: boolean) {
  if (value) localStorage.setItem(READING_AUTH_KEY, "1");
  else localStorage.removeItem(READING_AUTH_KEY);
}
