const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");

function createClassList() {
  const classes = new Set();
  return {
    add: (name) => classes.add(name),
    remove: (name) => classes.delete(name),
    contains: (name) => classes.has(name),
  };
}

function createBaseElement() {
  const attributes = Object.create(null);
  return {
    style: { display: "", height: "" },
    classList: createClassList(),
    innerHTML: "",
    setAttribute(attr, value) {
      attributes[attr] = value;
    },
    getAttribute(attr) {
      return Object.prototype.hasOwnProperty.call(attributes, attr)
        ? attributes[attr]
        : null;
    },
  };
}

function createButtonElement() {
  const element = {
    ...createBaseElement(),
    listeners: {},
    addEventListener(event, handler) {
      this.listeners[event] = handler;
    },
    click() {
      if (this.listeners.click) {
        this.listeners.click();
      }
    },
  };
  return element;
}

function createInputElement() {
  return {
    ...createBaseElement(),
    value: "",
  };
}

function createImageElement() {
  const element = createBaseElement();
  Object.defineProperty(element, "src", {
    get() {
      return element.getAttribute("src");
    },
    set(value) {
      element.setAttribute("src", value);
    },
    enumerable: true,
    configurable: true,
  });
  return element;
}

describe("Weather app interactions", () => {
  let elements;

  beforeEach(() => {
    const container = createBaseElement();
    const searchButton = createButtonElement();
    const searchInput = createInputElement();
    const weatherBox = createBaseElement();
    const weatherDetails = createBaseElement();
    const notFound = createBaseElement();
    const image = createImageElement();
    const temperature = createBaseElement();
    const description = createBaseElement();
    const humidity = createBaseElement();
    const wind = createBaseElement();

    elements = {
      ".container": container,
      ".search-box button": searchButton,
      ".search-box input": searchInput,
      ".weather-box": weatherBox,
      ".weather-details": weatherDetails,
      ".not-found": notFound,
      ".weather-box img": image,
      ".weather-box .temperature": temperature,
      ".weather-box .description": description,
      ".weather-details .humidity span": humidity,
      ".weather-details .wind span": wind,
    };

    global.document = {
      querySelector: (selector) => elements[selector] || null,
    };
  });

  afterEach(() => {
    delete global.fetch;
    delete global.document;
    const indexPath = require.resolve("../index.js");
    delete require.cache[indexPath];
  });

  const flushPromises = () => new Promise((resolve) => setImmediate(resolve));

  function createFetchMock(payload) {
    const mock = (...args) => {
      mock.calls.push(args);
      return Promise.resolve({
        json: () => Promise.resolve(payload),
      });
    };
    mock.calls = [];
    return mock;
  }

  it("shows not found error when API returns 404", async () => {
    const fetchMock = createFetchMock({ cod: "404" });
    global.fetch = fetchMock;

    elements[".search-box input"].value = "Unknown City";

    require("../index.js");

    elements[".search-box button"].click();
    await flushPromises();

    const container = elements[".container"];
    const weatherBox = elements[".weather-box"];
    const weatherDetails = elements[".weather-details"];
    const notFound = elements[".not-found"];

    assert.equal(fetchMock.calls.length, 1);
    assert.equal(container.style.height, "400px");
    assert.equal(weatherBox.style.display, "none");
    assert.equal(weatherDetails.style.display, "none");
    assert.equal(notFound.style.display, "block");
    assert.equal(notFound.classList.contains("fadeIn"), true);
  });

  it("updates weather information when API request succeeds", async () => {
    const apiResponse = {
      cod: 200,
      weather: [
        {
          main: "Clear",
          description: "ciel dégagé",
        },
      ],
      main: {
        temp: 21.7,
        humidity: 75,
      },
      wind: {
        speed: 5.4,
      },
    };

    const fetchMock = createFetchMock(apiResponse);
    global.fetch = fetchMock;

    elements[".search-box input"].value = "Paris";

    require("../index.js");

    elements[".search-box button"].click();
    await flushPromises();

    const notFound = elements[".not-found"];

    assert.equal(fetchMock.calls.length, 1);
    assert.equal(notFound.style.display, "none");
    assert.equal(notFound.classList.contains("fadeIn"), false);
    assert.equal(elements[".weather-box img"].getAttribute("src"), "clear.png");
    assert.equal(elements[".weather-box .temperature"].innerHTML, "21<span>°C</span>");
    assert.equal(elements[".weather-box .description"].innerHTML, "ciel dégagé");
    assert.equal(elements[".weather-details .humidity span"].innerHTML, "75%");
    assert.equal(elements[".weather-details .wind span"].innerHTML, "5Km/h");
    assert.equal(elements[".container"].style.height, "590px");
    assert.equal(
      elements[".weather-box"].classList.contains("fadeIn"),
      true
    );
    assert.equal(
      elements[".weather-details"].classList.contains("fadeIn"),
      true
    );
  });
});
