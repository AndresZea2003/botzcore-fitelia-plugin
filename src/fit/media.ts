// Las fotos y los audios de lo que se habla con los bots: se guardan enteros en botzcore, con la conversación; aquí se preparan y se leen.

/** Una foto, a un tamaño de verse en pantalla: las del teléfono pesan veinte veces más de lo que aquí hace falta. */
export async function shrink(file: File, most = 1440): Promise<{ file: Blob; width: number; height: number }> {
	const picture = await createImageBitmap(file);
	const scale = Math.min(1, most / Math.max(picture.width, picture.height));
	const [width, height] = [Math.round(picture.width * scale), Math.round(picture.height * scale)];
	if (scale === 1 && file.size < 400_000) return { file, width, height };
	const canvas = Object.assign(document.createElement('canvas'), { width, height });
	canvas.getContext('2d')!.drawImage(picture, 0, 0, width, height);
	const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.82));
	return { file: small ?? file, width, height };
}

/** Cómo suena un audio, en unas cuantas barras de 0 a 1, y cuánto dura. */
export async function heard(file: Blob, bars = 40): Promise<{ seconds: number; waves: number[] }> {
	const context = new OfflineAudioContext(1, 1, 16_000);
	const sound = await context.decodeAudioData(await file.arrayBuffer());
	const samples = sound.getChannelData(0);
	const each = Math.max(1, Math.floor(samples.length / bars));
	const levels = Array.from({ length: bars }, (_, at) => {
		let sum = 0;
		for (let i = at * each; i < (at + 1) * each; i += 8) sum += Math.abs(samples[i] ?? 0);
		return sum / (each / 8);
	});
	const most = Math.max(...levels, 0.001);
	return { seconds: sound.duration, waves: levels.map((one) => Math.round((one / most) * 100) / 100) };
}
