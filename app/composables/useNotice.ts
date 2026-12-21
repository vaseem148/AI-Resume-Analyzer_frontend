export interface NoticeText {
  text: string;
  bad: boolean;
  id: number;
}

/** One short message at the bottom of the page, read out by screen readers. */
export function useNotice() {
  const notice = useState<NoticeText | null>("notice", () => null);
  let count = 0;
  function show(text: string, bad = false) {
    const id = Date.now() + ++count;
    notice.value = { text, bad, id };
    setTimeout(
      () => {
        if (notice.value?.id === id) notice.value = null;
      },
      bad ? 9000 : 4500,
    );
  }
  return { notice, show, close: () => (notice.value = null) };
}
