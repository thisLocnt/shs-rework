/** Downloads base64 content as a file. */
export async function exportFile(name: string, base64: string, mimeType: string) {
  const link = document.createElement('a');
  link.href = `data:${mimeType};base64,${base64}`;
  link.download = name;
  link.click();
}
