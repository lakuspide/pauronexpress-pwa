import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BottomNav } from './shared/ui/bottom-nav';
import { BrandHeader } from './shared/ui/brand-header';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, BrandHeader, BottomNav],
  templateUrl: './app.html',
})
export class App {}
