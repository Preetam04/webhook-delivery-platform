import { WorkerRepository } from "./workers-repository";

const workerRepository = new WorkerRepository();

async function createLease(workerId: string, deliveryId: string) {
  if (workerId.trim().length === 0) throw Error("WorkerId Required");
  if (deliveryId.trim().length === 0) throw Error("DeliveryId Required");

  await workerRepository.createLease(workerId, deliveryId);

  console.log("Lease created");
}

async function updateLease(workerId: string, deliveryId: string) {
  if (workerId.trim().length === 0) throw Error("WorkerId Required");
  if (deliveryId.trim().length === 0) throw Error("DeliveryId Required");

  await workerRepository.updateLease(deliveryId, workerId);

  console.log("Lease updated");
}

async function processExpiredLease() {
  await workerRepository.processExpiredLease();
}

export { createLease, updateLease, processExpiredLease };
