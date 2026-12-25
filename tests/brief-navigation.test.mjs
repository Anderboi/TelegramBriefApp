import test from "node:test";
import assert from "node:assert/strict";

import {
  getNavigationState,
  getInitialBriefStep,
  resolveBriefStep,
  parseBriefStep,
} from "../lib/brief-navigation.ts";

const empty = () => ({
  commonData: null,
  residentsData: null,
  premisesData: null,
  interiorData: null,
  demolitionData: null,
  constructionData: null,
  equipmentData: null,
  engineeringData: null,
  drafts: {},
  editorDraft: null,
});

const complete = () => ({
  ...empty(),
  commonData: {},
  residentsData: {},
  premisesData: {},
  interiorData: {},
  demolitionData: {},
  constructionData: {},
  equipmentData: {},
  engineeringData: {},
});

test("New brief starts at step one", () => {
  const navigation = getNavigationState(empty());

  assert.equal(navigation.completedCount, 0);
  assert.equal(navigation.progress, 0);
  assert.equal(navigation.firstIncomplete, 1);
  assert.equal(navigation.steps[0].status, "not-started");
  assert.equal(navigation.steps[1].status, "locked");
  assert.equal(navigation.canExport, false);
});

test("Progress reflects confirmed sections", () => {
  const state = {
    ...empty(),
    commonData: {},
    residentsData: {},
  };

  const navigation = getNavigationState(state);

  assert.equal(navigation.completedCount, 2);
  assert.equal(navigation.progress, 25);
  assert.equal(navigation.firstIncomplete, 3);
});

test("Draft is not a completed section", () => {
  const state = {
    ...complete(),
    drafts: {
      commonData: { email: "invalid@" },
    },
  };

  const navigation = getNavigationState(state);

  assert.equal(navigation.completedCount, 7);
  assert.equal(navigation.steps[0].status, "in-progress");
  assert.equal(navigation.canExport, false);
});

test("Forward navigation cannot bypass confirmation", () => {
  const state = {
    ...empty(),
    commonData: {},
  };

  assert.equal(resolveBriefStep(7, state), 2);
  assert.equal(resolveBriefStep(8, state), 2);
  assert.equal(resolveBriefStep(1, state), 1);
});

test("Completed brief permits export", () => {
  const state = complete();

  assert.equal(getNavigationState(state).canExport, true);
  assert.equal(getNavigationState(state).progress, 100);
  assert.equal(resolveBriefStep(9, state), 9);
});

test("Explicit URL takes priority over saved step", () => {
  assert.equal(getInitialBriefStep(complete(), 2, 5), 2);
});

test("Saved step is restored", () => {
  assert.equal(getInitialBriefStep(complete(), null, 5), 5);
});

test("Resume falls back to first incomplete section", () => {
  const state = {
    ...empty(),
    commonData: {},
    residentsData: {},
  };

  assert.equal(getInitialBriefStep(state, null, null), 3);
});

test("Open editor takes navigation priority", () => {
  const state = {
    ...complete(),
    editorDraft: {
      section: "equipmentData",
      value: {},
    },
  };

  assert.equal(resolveBriefStep(1, state), 7);
  assert.equal(resolveBriefStep(9, state), 7);
  assert.equal(getNavigationState(state).canExport, false);
});

test("Invalid URL steps are rejected", () => {
  for (const value of [null, "", "0", "10", "-1", "2abc", "3.5", "NaN"]) {
    assert.equal(parseBriefStep(value), null);
  }

  assert.equal(parseBriefStep("1"), 1);
  assert.equal(parseBriefStep("9"), 9);
});

 test("Legacy confirmed answers require the new step without losing demolition", () => {
   const state = {...complete(), interiorData: null};
   assert.equal(getNavigationState(state).firstIncomplete, 4);
   assert.equal(getNavigationState(state).canExport, false);
   assert.equal(resolveBriefStep(8,state),4);
   assert.ok(state.demolitionData);
 });
 test("Planning and finishes have independent confirmations", () => {
   const state = {...complete(), demolitionData: null};
   assert.equal(getNavigationState(state).firstIncomplete,5);
   assert.equal(getNavigationState(state).steps[4].status,"not-started");
   const draft = {...complete(), drafts:{demolitionData:{planChange:true}}};
   assert.equal(getNavigationState(draft).firstIncomplete,5);
   assert.equal(getNavigationState(draft).canExport,false);
 });
 test("An existing construction editor remains accessible before the new section",()=>{
   const state={...complete(),interiorData:null,editorDraft:{section:"constructionData",value:{}}};
   assert.equal(resolveBriefStep(4,state),6);
   assert.equal(getNavigationState(state).steps[5].accessible,true);
 });
