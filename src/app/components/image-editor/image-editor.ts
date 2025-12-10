import { Component, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-image-editor',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './image-editor.html',
  styleUrl: './image-editor.css'
})
export class ImageEditorComponent implements AfterViewInit {
  @ViewChild('sourceCanvas') sourceCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('resultCanvas') resultCanvas!: ElementRef<HTMLCanvasElement>;

  private ctx!: CanvasRenderingContext2D;
  private image: HTMLImageElement | null = null;
  private isDrawing = false;
  private startX = 0;
  private startY = 0;

  // Selection coordinates
  selection = { x: 0, y: 0, w: 0, h: 0 };

  hasImage = false;
  hasResult = false;

  constructor() { }

  ngAfterViewInit(): void {
    const context = this.sourceCanvas.nativeElement.getContext('2d');
    if (context) {
      this.ctx = context;
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const reader = new FileReader();
      reader.onload = (e) => {
        this.image = new Image();
        this.image.onload = () => {
          this.hasImage = true;
          this.hasResult = false;
          this.drawOriginalImage();
        };
        this.image.src = e.target?.result as string;
      };
      reader.readAsDataURL(input.files[0]);
    }
  }

  drawOriginalImage(): void {
    if (!this.image || !this.ctx) return;

    // Set canvas size to image size
    this.sourceCanvas.nativeElement.width = this.image.width;
    this.sourceCanvas.nativeElement.height = this.image.height;

    this.ctx.drawImage(this.image, 0, 0);

    // Reset selection
    this.selection = { x: 0, y: 0, w: 0, h: 0 };
  }

  onMouseDown(event: MouseEvent): void {
    if (!this.hasImage) return;
    this.isDrawing = true;
    const rect = this.sourceCanvas.nativeElement.getBoundingClientRect();
    const scaleX = this.sourceCanvas.nativeElement.width / rect.width;
    const scaleY = this.sourceCanvas.nativeElement.height / rect.height;

    this.startX = (event.clientX - rect.left) * scaleX;
    this.startY = (event.clientY - rect.top) * scaleY;
  }

  onMouseMove(event: MouseEvent): void {
    if (!this.isDrawing || !this.hasImage) return;

    const rect = this.sourceCanvas.nativeElement.getBoundingClientRect();
    const scaleX = this.sourceCanvas.nativeElement.width / rect.width;
    const scaleY = this.sourceCanvas.nativeElement.height / rect.height;

    const currentX = (event.clientX - rect.left) * scaleX;
    const currentY = (event.clientY - rect.top) * scaleY;

    const width = currentX - this.startX;
    const height = currentY - this.startY;

    this.selection = {
      x: this.startX,
      y: this.startY,
      w: width,
      h: height
    };

    this.redrawCanvasWithSelection();
  }

  onMouseUp(): void {
    this.isDrawing = false;
    // Normalize selection (handle negative width/height)
    if (this.selection.w < 0) {
      this.selection.x += this.selection.w;
      this.selection.w = Math.abs(this.selection.w);
    }
    if (this.selection.h < 0) {
      this.selection.y += this.selection.h;
      this.selection.h = Math.abs(this.selection.h);
    }
  }

  redrawCanvasWithSelection(): void {
    if (!this.image || !this.ctx) return;

    // Clear and redraw image
    this.ctx.clearRect(0, 0, this.sourceCanvas.nativeElement.width, this.sourceCanvas.nativeElement.height);
    this.ctx.drawImage(this.image, 0, 0);

    // Draw selection rectangle
    this.ctx.strokeStyle = 'red';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(this.selection.x, this.selection.y, this.selection.w, this.selection.h);

    // Semi-transparent overlay outside selection (optional, but nice)
    // For simplicity, just the red box for now
  }

  extractText(): void {
    if (!this.image || !this.ctx || this.selection.w === 0 || this.selection.h === 0) return;

    // Get image data from the selected region
    // Note: We need to draw the original image again to get clean data without the red rectangle
    this.ctx.drawImage(this.image, 0, 0);
    const imageData = this.ctx.getImageData(this.selection.x, this.selection.y, this.selection.w, this.selection.h);

    // Restore selection rectangle visual
    this.redrawCanvasWithSelection();

    const data = imageData.data;

    // Create new image data for result
    const resultImageData = new ImageData(this.selection.w, this.selection.h);
    const resData = resultImageData.data;

    // Threshold for "black"
    const threshold = 100; // Adjustable

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      // Simple brightness check or just check if all channels are low
      if (r < threshold && g < threshold && b < threshold && a > 0) {
        // Keep it (make it pure black for clarity? or keep original color?)
        // User said "tomará el texto", usually implies keeping it visible.
        // Let's keep original color if it's black-ish.
        resData[i] = r;
        resData[i + 1] = g;
        resData[i + 2] = b;
        resData[i + 3] = a; // Keep alpha
      } else {
        // Make transparent
        resData[i] = 0;
        resData[i + 1] = 0;
        resData[i + 2] = 0;
        resData[i + 3] = 0;
      }
    }

    // Put on result canvas
    this.resultCanvas.nativeElement.width = this.selection.w;
    this.resultCanvas.nativeElement.height = this.selection.h;

    const resCtx = this.resultCanvas.nativeElement.getContext('2d');
    if (resCtx) {
      resCtx.putImageData(resultImageData, 0, 0);
      this.hasResult = true;
    }
  }

  downloadImage(): void {
    if (!this.hasResult) return;

    const link = document.createElement('a');
    link.download = 'extracted-text.png';
    link.href = this.resultCanvas.nativeElement.toDataURL('image/png');
    link.click();
  }
}
