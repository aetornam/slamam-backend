import { v4 as uuidv4 } from "uuid";
// import { createAddress } from "../services/addressService"; // TODO: Implement address service

/**
 * Transforms client-side order format to server-side format
 * @param orderData Client-side order data
 * @param userId User ID from the authenticated user
 * @returns Transformed order data that matches the server schema
 */
export const transformOrderData = async (orderData: any, userId: string) => {
  // Create billing address
  const billingAddressData = {
    user_id: userId,
    address_type: "billing",
    first_name: orderData.billingAddress.firstName,
    last_name: orderData.billingAddress.lastName,
    company_name: orderData.billingAddress.companyName || null,
    country: orderData.billingAddress.country,
    street_address: orderData.billingAddress.streetAddress,
    apartment: orderData.billingAddress.apartment || null,
    city: orderData.billingAddress.city,
    state: orderData.billingAddress.state || null,
    phone: orderData.billingAddress.phone,
    email: orderData.billingAddress.email,
    is_default: false,
  };

  // const billingAddress = await createAddress(billingAddressData); // TODO: Implement
  const billingAddress: any = { id: uuidv4() }; // Temporary placeholder

  // Create shipping address if not same as billing
  let shippingAddress = null;
  if (!orderData.shippingAddress.sameAsBilling) {
    const shippingAddressData = {
      user_id: userId,
      address_type: "shipping",
      first_name: orderData.shippingAddress.firstName,
      last_name: orderData.shippingAddress.lastName,
      company_name: orderData.shippingAddress.companyName || null,
      country: orderData.shippingAddress.country,
      street_address: orderData.shippingAddress.streetAddress,
      apartment: orderData.shippingAddress.apartment || null,
      city: orderData.shippingAddress.city,
      state: orderData.shippingAddress.state || null,
      phone: orderData.shippingAddress.phone,
      email: orderData.shippingAddress.email,
      is_default: false,
    };
    // shippingAddress = await createAddress(shippingAddressData); // TODO: Implement
    shippingAddress = { id: uuidv4() }; // Temporary placeholder
  } else {
    // If shipping is same as billing, use the billing address for both
    shippingAddress = billingAddress;
  }

  // Transform items
  const transformedItems = orderData.items.map((item: any) => ({
    product_id: item.id, // Assuming this is a UUID
    product_title: item.title,
    quantity: item.quantity,
    unit_price: item.price,
    shipping_type: "local", // Default to local shipping
    subtotal: item.subtotal,
  }));

  // Extract payment method from payment details
  const paymentMethod = orderData.paymentDetails.paymentMethod;

  // Create payment details object
  let paymentDetails = null;
  if (paymentMethod === "card") {
    paymentDetails = {
      payment_provider: "stripe", // Example provider
      amount: orderData.total,
      card_last_four: orderData.paymentDetails.cardDetails?.cardNumber?.slice(-4) || null,
    };
  } else if (paymentMethod === "momo") {
    paymentDetails = {
      payment_provider: "momo",
      amount: orderData.total,
      mobile_number: orderData.paymentDetails.mobileNumber || null,
    };
  } else {
    paymentDetails = {
      payment_provider: "cash",
      amount: orderData.total,
    };
  }

  // Construct the transformed order data
  const transformedOrderData = {
    user_id: userId,
    order_number: orderData.orderNumber,
    billing_address_id: billingAddress.id,
    shipping_address_id: shippingAddress.id,
    subtotal: orderData.subtotal,
    shipping_cost: orderData.shippingCost,
    tax: orderData.tax,
    discount: orderData.discount || 0,
    total: orderData.total,
    shipping_method: orderData.shippingMethod,
    payment_method: paymentMethod,
    payment_status: orderData.paymentStatus || "pending",
    order_status: orderData.orderStatus || "pending",
    notes: orderData.notes || null,
    items: transformedItems,
    payment_details: paymentDetails,
  };

  return transformedOrderData;
};
