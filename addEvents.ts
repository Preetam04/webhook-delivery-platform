import { eventTypes } from "./src/utils/event-types";

async function addEvents() {
  for (let i = 0; i < 25; i++) {
    const random = Math.floor(Math.random() * eventTypes.length);

    // console.log(eventTypes[random]);

    // console.log(eventTypes);

    const body = {
      type: eventTypes[random],
      payload: {
        data: `data about ${eventTypes[random]}`,
      },
    };

    await fetch("http://localhost:8000/api/v1/events/hooks", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    console.log("Event added");
  }
}

addEvents();
