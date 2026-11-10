/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    configuracion: import('./lib/configuracion').Configuracion;
  }
}
