export const bkash_auth = async (credentials: {
  username: string;
  password: string;
  app_key: string;
  app_secret: string;
}) => {
  try {
    // Use provided credentials or fall back to environment variables
    const username = credentials?.username;
    const password = credentials?.password;
    const app_key = credentials?.app_key;
    const app_secret = credentials?.app_secret;

    const response = await fetch(process.env.BKASH_GRANT_TOKEN_URL as string, {
      method: "POST",
      body: JSON.stringify({
        app_key,
        app_secret,
      }),
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        username: username as string,
        password: password as string,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        `bKash auth failed: ${
          data.errorMessage || data.statusMessage || "HTTP " + response.status
        }`
      );
    }

    return data.id_token;
  } catch (error) {
    console.error("bKash authentication error:", error);
    throw new Error((error as any).message || "bKash authentication failed");
  }
};

export const bkash_create_payment = async (paymentData: {
  amount: number;
  callbackURL: string;
  merchantInvoiceNumber: string;
  id_token: string;
  app_key: string;
}) => {
  try {
    // Use provided app_key or fall back to environment variable
    const app_key = paymentData.app_key;

    const response = await fetch(
      process.env.BKASH_CREATE_PAYMENT_URL as string,
      {
        method: "POST",
        body: JSON.stringify({
          mode: "0011",
          payerReference: " ",
          callbackURL: paymentData.callbackURL,
          amount: paymentData.amount,
          currency: "BDT",
          intent: "sale",
          merchantInvoiceNumber: paymentData.merchantInvoiceNumber,
        }),
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          authorization: paymentData.id_token,
          "x-app-key": app_key as string,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        `bKash payment creation failed: ${
          data.errorMessage || data.statusMessage || "HTTP " + response.status
        }`
      );
    }

    return data;
  } catch (error) {
    console.error("bKash payment creation error:", error);
    throw new Error((error as any).message || "Failed to create bKash payment");
  }
};

export const bkash_execute_payment = async (paymentData: {
  paymentID: string;
  id_token: string;
  app_key: string;
}) => {
  try {
    // Use provided app_key or fall back to environment variable
    const app_key = paymentData.app_key;

    const response = await fetch(
      process.env.BKASH_EXECUTE_PAYMENT_URL as string,
      {
        method: "POST",
        body: JSON.stringify({
          paymentID: paymentData.paymentID,
        }),
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          authorization: paymentData.id_token,
          "x-app-key": app_key as string,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        `bKash execution failed: ${
          data.errorMessage || data.statusMessage || "HTTP " + response.status
        }`
      );
    }

    return data;
  } catch (error) {
    console.error("bKash execute payment error:", error);
    throw new Error(
      (error as any).message || "Failed to execute bKash payment"
    );
  }
};
