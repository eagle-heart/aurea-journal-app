import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { IonApp } from '@ionic/angular/standalone';
import { AureaBottomMenuComponent } from './shared/bottom-menu/aurea-bottom-menu.component';

@Component({
  selector: 'app-root',
  imports: [IonApp, RouterOutlet, AureaBottomMenuComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class App {}
