import { WorkerRepository } from "./workers-repository";

const workerRepository = new WorkerRepository();

async function createLease(workerId: string, deliveryId: string) {
  if (workerId.trim().length === 0) throw Error("WorkerId Required");
  if (deliveryId.trim().length === 0) throw Error("DeliveryId Required");

  await workerRepository.createLease(workerId, deliveryId);

  console.log("Lease created");
}

export { createLease };
