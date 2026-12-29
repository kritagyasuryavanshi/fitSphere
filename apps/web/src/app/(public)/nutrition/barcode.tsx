'use client';

import { Button, Input } from '@fitsphere/ui';
import { useEffect, useRef, useState } from 'react';
import { readBarcode } from '@/lib/food-entry';
import { foods, type Food } from '@/lib/nutrition-plate';
import { FoodPicker, hint } from './parts';

// TypeScript has no types for this browser API yet.
type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type DetectorClass = { new (options: { formats: string[] }): Detector; getSupportedFormats: () => Promise<string[]> };
const detectorClass = () => (globalThis as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
const FORMATS = ['ean_13', 'ean_8', 'upc_a'];
const SCAN_SECONDS = 60;
const clockNow = () => performance.now();
const typeInstead = 'Type the number under the bars instead.';

/** Barcode to food id, confirmed by the person. Kept only while the page is open. */
export type Matches = Readonly<Record<string, string>>;

/** The parent keeps `text`, because this panel is removed when the person leaves it. */
type Props = { text: string; onText: (text: string) => void; matches: Matches; list: readonly Food[]; onMatch: (code: string, id: string) => void };

export function BarcodeEntry({ text, onText, matches, list, onMatch }: Props) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [scanning, setScanning] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stopper = useRef<(() => void) | null>(null);
  // Leaving this panel turns the camera off.
  useEffect(() => () => stopper.current?.(), []);

  const canScan = Boolean(detectorClass() && globalThis.navigator?.mediaDevices?.getUserMedia);
  const known = foods.find((f) => f.id === matches[code]);

  function check(value: string) {
    const result = readBarcode(value);
    onText(value);
    setCode(result.ok ? result.code : '');
    setError(result.ok ? '' : result.error);
  }

  async function scan() {
    const Detect = detectorClass();
    const v = video.current;
    if (!Detect || !v || stopper.current) return;
    let stopped = false;
    let stream: MediaStream | undefined;
    const stop = () => {
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
      v.srcObject = null;
      stopper.current = null;
      setScanning(false);
    };
    stopper.current = stop;
    setMessage('');
    setScanning(true);
    try {
      const available = await Detect.getSupportedFormats();
      const formats = FORMATS.filter((f) => available.includes(f));
      if (!formats.length) throw new Error('No barcode formats');
      if (stopped) return;
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (stopped) return stream.getTracks().forEach((t) => t.stop());
      v.srcObject = stream;
      await v.play();
      const detector = new Detect({ formats });
      const end = clockNow() + SCAN_SECONDS * 1000;
      while (!stopped && clockNow() < end) {
        const found = (await detector.detect(v)).map((b) => b.rawValue).find((value) => readBarcode(value).ok);
        if (stopped) return;
        if (found) {
          stop();
          check(found);
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      if (stopped) return;
      stop();
      setMessage(`No barcode found. ${typeInstead}`);
    } catch (e) {
      if (stopped) return;
      stop();
      const name = e instanceof DOMException ? e.name : '';
      setMessage(`${name === 'NotAllowedError' ? 'Camera access is off.' : name === 'NotFoundError' ? 'No camera was found.' : 'Scanning does not work on this device.'} ${typeInstead}`);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {canScan ? (
        <Button size="small" variant="light" className="self-start" onClick={scanning ? () => stopper.current?.() : () => void scan()}>
          {scanning ? 'Stop the camera' : 'Scan with the camera'}
        </Button>
      ) : (
        <p className={hint}>This browser cannot scan barcodes. {typeInstead}</p>
      )}
      <video ref={video} hidden={!scanning} muted playsInline aria-label="Camera for barcodes" className="max-h-[50svh] w-full max-w-[420px] rounded-card bg-ink object-cover" />
      <p role="status" className="m-0 text-[15px] empty:hidden">
        {scanning ? 'Point the camera at the bars. No picture is kept or sent.' : message}
      </p>
      <form
        className="flex max-w-[420px] items-start gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          check(text);
        }}
      >
        <div className="min-w-0 flex-1">
          <Input
            label="Barcode number"
            inputMode="numeric"
            autoComplete="off"
            value={text}
            error={error || undefined}
            onChange={(e) => {
              onText(e.target.value);
              setCode('');
              setError('');
            }}
          />
        </div>
        <Button type="submit" size="small" className="mt-[30px] min-h-12">
          Check number
        </Button>
      </form>
      <div role="status" className="empty:hidden">
        {code ? (
          <p className="m-0 text-[15px]">
            {known
              ? `You matched ${code} to ${known.name}.`
              : `We do not know product ${code}, because we have no product list. If the pack holds one plain food, match it yourself. If it is a mix, do not match it.`}
          </p>
        ) : null}
      </div>
      {code ? (
        <>
          {known ? (
            <Button size="small" variant="ink" className="self-start" onClick={() => onMatch(code, known.id)}>
              Use {known.name}
            </Button>
          ) : null}
          <FoodPicker label={known ? 'Match it to another food' : 'This pack is'} action="Confirm match" list={list} onPick={(f) => onMatch(code, f.id)} />
        </>
      ) : null}
      <p className={hint}>Your matches are forgotten when you close or reload this page. Food values here are not from the pack.</p>
    </div>
  );
}
