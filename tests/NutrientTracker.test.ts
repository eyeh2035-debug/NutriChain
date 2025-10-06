import { describe, it, expect, beforeEach } from "vitest";
import { bufferCV, stringAsciiCV, uintCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_BATCH_NOT_FOUND = 101;
const ERR_INVALID_HASH = 102;
const ERR_INVALID_EVENT_TYPE = 103;
const ERR_INVALID_DESCRIPTION = 104;
const ERR_EVENT_LIST_FULL = 105;
const ERR_INVALID_NUTRIENT_LEVEL = 107;
const ERR_AUTHORITY_NOT_VERIFIED = 109;
const ERR_MAX_BATCHES_EXCEEDED = 114;
const ERR_INVALID_FOOD_TYPE = 115;
const ERR_INVALID_NUTRIENT_CATEGORY = 116;
const ERR_INVALID_QUANTITY = 117;
const ERR_INVALID_LOCATION = 118;
const ERR_INVALID_CURRENCY = 119;
const ERR_INVALID_EXPIRY = 120;

interface Batch {
  nutrientHash: Uint8Array;
  description: string;
  creator: string;
  lastUpdated: number;
  events: Array<{ eventType: string; nutrientHash: Uint8Array; timestamp: number; updater: string; nutrientLevel: number; status: boolean }>;
  foodType: string;
  nutrientCategory: string;
  quantity: number;
  location: string;
  currency: string;
  expiry: number;
  status: boolean;
}

interface BatchUpdate {
  updateDescription: string;
  updateTimestamp: number;
  updater: string;
  updateNutrientLevel: number;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class NutrientTrackerMock {
  state: {
    nextBatchId: number;
    maxBatches: number;
    authorityContract: string | null;
    batches: Map<number, Batch>;
    batchUpdates: Map<number, BatchUpdate>;
  } = {
    nextBatchId: 0,
    maxBatches: 10000,
    authorityContract: null,
    batches: new Map(),
    batchUpdates: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextBatchId: 0,
      maxBatches: 10000,
      authorityContract: null,
      batches: new Map(),
      batchUpdates: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") {
      return { ok: false, value: false };
    }
    if (this.state.authorityContract !== null) {
      return { ok: false, value: false };
    }
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  createBatch(
    nutrientHash: Uint8Array,
    description: string,
    foodType: string,
    nutrientCategory: string,
    quantity: number,
    location: string,
    currency: string,
    expiry: number,
    nutrientLevel: number
  ): Result<number> {
    if (this.state.nextBatchId >= this.state.maxBatches) return { ok: false, value: ERR_MAX_BATCHES_EXCEEDED };
    if (nutrientHash.length !== 32) return { ok: false, value: ERR_INVALID_HASH };
    if (!description || description.length > 256) return { ok: false, value: ERR_INVALID_DESCRIPTION };
    if (!["flour", "rice", "oil"].includes(foodType)) return { ok: false, value: ERR_INVALID_FOOD_TYPE };
    if (!["vitamin", "mineral", "protein"].includes(nutrientCategory)) return { ok: false, value: ERR_INVALID_NUTRIENT_CATEGORY };
    if (quantity <= 0) return { ok: false, value: ERR_INVALID_QUANTITY };
    if (!location || location.length > 100) return { ok: false, value: ERR_INVALID_LOCATION };
    if (!["STX", "USD", "BTC"].includes(currency)) return { ok: false, value: ERR_INVALID_CURRENCY };
    if (expiry <= this.blockHeight) return { ok: false, value: ERR_INVALID_EXPIRY };
    if (nutrientLevel <= 0) return { ok: false, value: ERR_INVALID_NUTRIENT_LEVEL };
    if (!this.state.authorityContract) return { ok: false, value: ERR_AUTHORITY_NOT_VERIFIED };

    const id = this.state.nextBatchId;
    const batch: Batch = {
      nutrientHash,
      description,
      creator: this.caller,
      lastUpdated: this.blockHeight,
      events: [],
      foodType,
      nutrientCategory,
      quantity,
      location,
      currency,
      expiry,
      status: true,
    };
    this.state.batches.set(id, batch);
    this.state.nextBatchId++;
    return { ok: true, value: id };
  }

  addNutrientEvent(
    batchId: number,
    nutrientHash: Uint8Array,
    eventType: string,
    description: string,
    nutrientLevel: number,
    status: boolean
  ): Result<boolean> {
    const batch = this.state.batches.get(batchId);
    if (!batch) return { ok: false, value: false };
    if (batch.creator !== this.caller) return { ok: false, value: false };
    if (nutrientHash.length !== 32) return { ok: false, value: false };
    if (!eventType || eventType.length > 50) return { ok: false, value: false };
    if (!description || description.length > 256) return { ok: false, value: false };
    if (nutrientLevel <= 0) return { ok: false, value: false };
    if (batch.events.length >= 100) return { ok: false, value: false };

    const updated: Batch = {
      ...batch,
      nutrientHash,
      description,
      lastUpdated: this.blockHeight,
      events: [...batch.events, { eventType, nutrientHash, timestamp: this.blockHeight, updater: this.caller, nutrientLevel, status }],
    };
    this.state.batches.set(batchId, updated);
    return { ok: true, value: true };
  }

  updateBatch(batchId: number, updateDescription: string, updateNutrientLevel: number): Result<boolean> {
    const batch = this.state.batches.get(batchId);
    if (!batch) return { ok: false, value: false };
    if (batch.creator !== this.caller) return { ok: false, value: false };
    if (!updateDescription || updateDescription.length > 256) return { ok: false, value: false };
    if (updateNutrientLevel <= 0) return { ok: false, value: false };

    const updated: Batch = {
      ...batch,
      description: updateDescription,
      lastUpdated: this.blockHeight,
    };
    this.state.batches.set(batchId, updated);
    this.state.batchUpdates.set(batchId, {
      updateDescription,
      updateTimestamp: this.blockHeight,
      updater: this.caller,
      updateNutrientLevel,
    });
    return { ok: true, value: true };
  }

  getBatchDetails(batchId: number): Batch | null {
    return this.state.batches.get(batchId) || null;
  }

  getLatestNutrientHash(batchId: number): Result<Uint8Array> {
    const batch = this.state.batches.get(batchId);
    if (!batch) return { ok: false, value: new Uint8Array() };
    return { ok: true, value: batch.nutrientHash };
  }

  getBatchCount(): Result<number> {
    return { ok: true, value: this.state.nextBatchId };
  }
}

describe("NutrientTracker", () => {
  let contract: NutrientTrackerMock;

  beforeEach(() => {
    contract = new NutrientTrackerMock();
    contract.reset();
  });

  it("creates a batch successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = new Uint8Array(32).fill(1);
    const result = contract.createBatch(
      hash,
      "Fortified Flour",
      "flour",
      "vitamin",
      1000,
      "Warehouse A",
      "STX",
      100,
      50
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);

    const batch = contract.getBatchDetails(0);
    expect(batch?.description).toBe("Fortified Flour");
    expect(batch?.foodType).toBe("flour");
    expect(batch?.nutrientCategory).toBe("vitamin");
    expect(batch?.quantity).toBe(1000);
    expect(batch?.location).toBe("Warehouse A");
    expect(batch?.currency).toBe("STX");
    expect(batch?.expiry).toBe(100);
    expect(batch?.status).toBe(true);
  });

  it("rejects batch creation without authority", () => {
    const hash = new Uint8Array(32).fill(1);
    const result = contract.createBatch(
      hash,
      "Fortified Flour",
      "flour",
      "vitamin",
      1000,
      "Warehouse A",
      "STX",
      100,
      50
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AUTHORITY_NOT_VERIFIED);
  });

  it("rejects invalid hash", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = new Uint8Array(31).fill(1);
    const result = contract.createBatch(
      hash,
      "Fortified Flour",
      "flour",
      "vitamin",
      1000,
      "Warehouse A",
      "STX",
      100,
      50
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_HASH);
  });

  it("adds nutrient event successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = new Uint8Array(32).fill(1);
    contract.createBatch(
      hash,
      "Fortified Flour",
      "flour",
      "vitamin",
      1000,
      "Warehouse A",
      "STX",
      100,
      50
    );
    const newHash = new Uint8Array(32).fill(2);
    const result = contract.addNutrientEvent(0, newHash, "testing", "Updated desc", 60, true);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const batch = contract.getBatchDetails(0);
    expect(batch?.events.length).toBe(1);
    expect(batch?.events[0].eventType).toBe("testing");
    expect(batch?.description).toBe("Updated desc");
  });

  it("rejects add event for non-creator", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = new Uint8Array(32).fill(1);
    contract.createBatch(
      hash,
      "Fortified Flour",
      "flour",
      "vitamin",
      1000,
      "Warehouse A",
      "STX",
      100,
      50
    );
    contract.caller = "ST3FAKE";
    const newHash = new Uint8Array(32).fill(2);
    const result = contract.addNutrientEvent(0, newHash, "testing", "Updated desc", 60, true);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("updates batch successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = new Uint8Array(32).fill(1);
    contract.createBatch(
      hash,
      "Fortified Flour",
      "flour",
      "vitamin",
      1000,
      "Warehouse A",
      "STX",
      100,
      50
    );
    const result = contract.updateBatch(0, "New Desc", 70);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const batch = contract.getBatchDetails(0);
    expect(batch?.description).toBe("New Desc");
    const update = contract.state.batchUpdates.get(0);
    expect(update?.updateDescription).toBe("New Desc");
    expect(update?.updateNutrientLevel).toBe(70);
  });

  it("rejects update for non-existent batch", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.updateBatch(99, "New Desc", 70);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("gets latest nutrient hash", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = new Uint8Array(32).fill(1);
    contract.createBatch(
      hash,
      "Fortified Flour",
      "flour",
      "vitamin",
      1000,
      "Warehouse A",
      "STX",
      100,
      50
    );
    const result = contract.getLatestNutrientHash(0);
    expect(result.ok).toBe(true);
    expect(result.value).toEqual(hash);
  });

  it("rejects get hash for non-existent batch", () => {
    const result = contract.getLatestNutrientHash(99);
    expect(result.ok).toBe(false);
  });

  it("gets batch count", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = new Uint8Array(32).fill(1);
    contract.createBatch(
      hash,
      "Batch1",
      "flour",
      "vitamin",
      1000,
      "Warehouse A",
      "STX",
      100,
      50
    );
    contract.createBatch(
      hash,
      "Batch2",
      "rice",
      "mineral",
      2000,
      "Warehouse B",
      "USD",
      200,
      60
    );
    const result = contract.getBatchCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("rejects event add when list full", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = new Uint8Array(32).fill(1);
    contract.createBatch(
      hash,
      "Fortified Flour",
      "flour",
      "vitamin",
      1000,
      "Warehouse A",
      "STX",
      100,
      50
    );
    const batch = contract.state.batches.get(0)!;
    batch.events = new Array(100).fill({ eventType: "test", nutrientHash: hash, timestamp: 0, updater: "ST1TEST", nutrientLevel: 50, status: true });
    const newHash = new Uint8Array(32).fill(2);
    const result = contract.addNutrientEvent(0, newHash, "testing", "Updated desc", 60, true);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("rejects max batches exceeded", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.state.maxBatches = 1;
    const hash = new Uint8Array(32).fill(1);
    contract.createBatch(
      hash,
      "Batch1",
      "flour",
      "vitamin",
      1000,
      "Warehouse A",
      "STX",
      100,
      50
    );
    const result = contract.createBatch(
      hash,
      "Batch2",
      "rice",
      "mineral",
      2000,
      "Warehouse B",
      "USD",
      200,
      60
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_BATCHES_EXCEEDED);
  });
});