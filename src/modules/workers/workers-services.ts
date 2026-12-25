import { WorkerRepository } from "./workers-repository";

const workerRepository = new WorkerRepository();

async function updateHeartBeat(name: string) {
  if (name.trim().length === 0) throw new Error("Worker name can't be empty");

  await workerRepository.updateWorkerHeartbeat(name);
}

async function removeHeartbeat(name: string) {
  if (name.trim().length === 0) throw new Error("Worker name can't be empty");

  await workerRepository.removeWorker(name);
}

export { updateHeartBeat, removeHeartbeat };
