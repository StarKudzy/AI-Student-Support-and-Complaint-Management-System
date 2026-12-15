"use strict";

const test = require("node:test");
const assert = require("node:assert");

const {
    shouldUseFallback
} = require("../services/ai/aiProvider");


// ======================================
// FALLBACK TESTS
// ======================================

test("Allows fallback on AI timeout", () => {

    const error = {
        code: "AI_TIMEOUT"
    };

    assert.equal(shouldUseFallback(error), true);

});


test("Allows fallback when API key is missing", () => {

    const error = {
        code: "AI_MISSING_API_KEY"
    };

    assert.equal(shouldUseFallback(error), true);

});


test("Allows fallback on connection reset", () => {

    const error = {
        code: "ECONNRESET"
    };

    assert.equal(shouldUseFallback(error), true);

});


test("Allows fallback on connection refused", () => {

    const error = {
        code: "ECONNREFUSED"
    };

    assert.equal(shouldUseFallback(error), true);

});


test("Allows fallback on HTTP 429", () => {

    const error = {
        status: 429
    };

    assert.equal(shouldUseFallback(error), true);

});


test("Allows fallback on HTTP 503", () => {

    const error = {
        status: 503
    };

    assert.equal(shouldUseFallback(error), true);

});


test("Does not allow fallback on HTTP 400", () => {

    const error = {
        status: 400
    };

    assert.equal(shouldUseFallback(error), false);

});


test("Does not allow fallback on HTTP 401", () => {

    const error = {
        status: 401
    };

    assert.equal(shouldUseFallback(error), false);

});


test("Does not allow fallback on unknown errors", () => {

    const error = {
        code: "UNKNOWN_ERROR"
    };

    assert.equal(shouldUseFallback(error), false);

});


test("Allows fallback on TypeError network failures", () => {

    const error = new TypeError("fetch failed");

    assert.equal(shouldUseFallback(error), true);

});