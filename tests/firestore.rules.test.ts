import fs from "node:fs";
import path from "node:path";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, deleteDoc } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: "XpenserPro-rules-test",
    firestore: {
      rules: fs.readFileSync(
        path.resolve(__dirname, "../firestore.rules"),
        "utf8",
      ),
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe("XpenserPro Firestore Security Rules", () => {
  it("denies unauthenticated read and write access", async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, "users/userA/transactions/t1")));
    await assertFails(
      setDoc(doc(anonDb, "users/userA/transactions/t1"), {
        title: "Unauthorized",
        amountPaise: 1000,
        type: "expense",
        categoryId: "coffee",
        date: "2026-12-31",
      }),
    );
  });

  it("allows User A to manage own transactions and rejects User B", async () => {
    const userADb = testEnv.authenticatedContext("userA").firestore();
    const userBDb = testEnv.authenticatedContext("userB").firestore();

    const validTx = {
      title: "Groceries",
      amountPaise: 45050,
      type: "expense",
      categoryId: "groceries",
      date: "2026-12-31",
      accountId: "acc1",
    };

    await assertSucceeds(
      setDoc(doc(userADb, "users/userA/transactions/t1"), validTx),
    );
    await assertSucceeds(getDoc(doc(userADb, "users/userA/transactions/t1")));

    // Cross-user isolation (IDOR checks)
    await assertFails(getDoc(doc(userBDb, "users/userA/transactions/t1")));
    await assertFails(
      setDoc(doc(userBDb, "users/userA/transactions/t1"), {
        ...validTx,
        title: "Tampered",
      }),
    );
    await assertFails(deleteDoc(doc(userBDb, "users/userA/transactions/t1")));
  });

  it("rejects negative, zero, oversized amounts, bad dates, and self-transfers", async () => {
    const userADb = testEnv.authenticatedContext("userA").firestore();

    await assertFails(
      setDoc(doc(userADb, "users/userA/transactions/neg"), {
        title: "Negative",
        amountPaise: -500,
        type: "expense",
        categoryId: "coffee",
        date: "2026-12-31",
      }),
    );

    await assertFails(
      setDoc(doc(userADb, "users/userA/transactions/huge"), {
        title: "Too large",
        amountPaise: 100000000001,
        type: "expense",
        categoryId: "coffee",
        date: "2026-12-31",
      }),
    );

    await assertFails(
      setDoc(doc(userADb, "users/userA/transactions/bad-date"), {
        title: "Bad date",
        amountPaise: 1000,
        type: "expense",
        categoryId: "coffee",
        date: "31-12-2026",
      }),
    );

    await assertFails(
      setDoc(doc(userADb, "users/userA/transactions/self-transfer"), {
        title: "Loop",
        amountPaise: 1000,
        type: "transfer",
        categoryId: "account_transfer",
        date: "2026-12-31",
        accountId: "acc1",
        toAccountId: "acc1",
      }),
    );
  });

  it("enforces bounds on manual account balances and cross-user isolation", async () => {
    const userADb = testEnv.authenticatedContext("userA").firestore();
    const userBDb = testEnv.authenticatedContext("userB").firestore();

    await assertSucceeds(
      setDoc(doc(userADb, "users/userA/accounts/a1"), {
        name: "Savings",
        type: "savings",
        openingBalancePaise: 500000,
        currentBalancePaise: 500000,
      }),
    );

    await assertFails(getDoc(doc(userBDb, "users/userA/accounts/a1")));

    await assertFails(
      setDoc(doc(userADb, "users/userA/accounts/a2"), {
        name: "Overflow",
        type: "bank",
        openingBalancePaise: 200000000000,
        currentBalancePaise: 200000000000,
      }),
    );
  });
});
