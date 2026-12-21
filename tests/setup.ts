import { config } from "@vue/test-utils";
import { defineStore } from "pinia";
import * as vue from "vue";
import { createI18n, useI18n } from "vue-i18n";
import AppIcon from "../app/components/AppIcon.vue";
import GainText from "../app/components/GainText.vue";
import { useWords } from "../app/composables/useWords";
import * as format from "../app/utils/format";
import * as marker from "../app/utils/marker";
import * as problem from "../app/utils/problem";
import en from "../i18n/locales/en.json";

// Nuxt brings these names into every file. Here they are made known by hand. Vue also has a
// "Text" and a "Comment", which must not hide those of the browser.
const small = Object.fromEntries(Object.entries(vue).filter(([name]) => /^[a-z]/.test(name)));
Object.assign(globalThis, small, { defineStore, useI18n, useWords }, format, marker, problem);
config.global.plugins = [createI18n({ legacy: false, locale: "en", messages: { en } })];
config.global.mocks = { ...format, ...marker };
config.global.components = { AppIcon, GainText };
