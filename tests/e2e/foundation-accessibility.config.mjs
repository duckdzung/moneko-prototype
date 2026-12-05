import {defineConfig} from '@playwright/test';
import visual from './visual-baseline.config.mjs';
export default defineConfig({...visual,testMatch:'foundation-accessibility.capture.mjs',outputDir:'foundation-accessibility-results',timeout:180000});
