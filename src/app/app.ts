import { Component, signal } from '@angular/core';
import { ImageEditorComponent } from './components/image-editor/image-editor';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ImageEditorComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class App {
  protected readonly title = signal('extracttext');
}
