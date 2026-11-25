/** Пример документа не загрузился (ошибка сервера или пришла не картинка) — код ошибки "sample". */
export function sampleError(ok: boolean, contentType: string): "sample" | null {
  return ok && contentType.startsWith("image/") ? null : "sample";
}
