const FLASH_RECALL_AUTH_KEY = "flashrecall.teacher.authed";

export function isFlashRecallTeacherAuthed() {
  return localStorage.getItem(FLASH_RECALL_AUTH_KEY) === "1";
}

export function setFlashRecallTeacherAuthed(value: boolean) {
  if (value) localStorage.setItem(FLASH_RECALL_AUTH_KEY, "1");
  else localStorage.removeItem(FLASH_RECALL_AUTH_KEY);
}
