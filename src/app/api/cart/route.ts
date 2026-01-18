import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { CartModel } from "@/features/client/cart/schema/cart.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

// GET - Fetch cart items
export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("session_id");

    let cart;
    let customerId = null;

    // Find customer by phone number if session exists
    if (session?.user?.phone) {
      const customer = await CustomerModel.findOne({
        phone: session.user.phone,
      }).select("_id");

      if (customer) {
        customerId = customer._id;
      }
    }

    if (customerId) {
      // Logged-in user with customer record
      cart = await CartModel.findOne({ customer_id: customerId })
        .populate({
          path: "items.product_variant_id",
          model: ProductVariantModel,
        })
        .populate({
          path: "items.product_id",
          model: ProductModel,
          populate: [
            { path: "category_id", model: "Category" },
            { path: "brand", model: "Brand" },
          ],
        })
        .lean();
    } else if (sessionId) {
      // Non-logged-in user or logged-in without customer record
      cart = await CartModel.findOne({ session_id: sessionId })
        .populate({
          path: "items.product_variant_id",
          model: ProductVariantModel,
        })
        .populate({
          path: "items.product_id",
          model: ProductModel,
          populate: [
            { path: "category_id", model: "Category" },
            { path: "brand", model: "Brand" },
          ],
        })
        .lean();
    }

    return NextResponse.json({
      success: true,
      data: {
        cart: cart || { items: [] },
      },
    });
  } catch (error: any) {
    console.error("Error fetching cart:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          message: error.message || "Failed to fetch cart",
        },
      },
      { status: 500 },
    );
  }
}

// POST - Add item to cart
export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();
    const session = await getServerSession(authOptions);
    const body = await request.json();
    const {
      product_variant_id,
      product_id,
      quantity,
      session_id,
      selected_attributes,
    } = body;

    if (!product_variant_id || !product_id || !quantity) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message:
              "Missing required fields: product_variant_id, product_id, or quantity",
          },
        },
        { status: 400 },
      );
    }

    // Verify product and variant exist
    const [product, variant] = await Promise.all([
      ProductModel.findById(product_id),
      ProductVariantModel.findById(product_variant_id),
    ]);

    if (!product) {
      return NextResponse.json(
        {
          success: false,
          error: { message: "Product not found" },
        },
        { status: 404 },
      );
    }

    if (!variant) {
      return NextResponse.json(
        {
          success: false,
          error: { message: "Product variant not found" },
        },
        { status: 404 },
      );
    }

    let cart;
    let customerId = null;

    // Find customer by phone number if session exists
    if (session?.user?.phone) {
      const customer = await CustomerModel.findOne({
        phone: session.user.phone,
      }).select("_id");

      if (customer) {
        customerId = customer._id;
      }
    }

    if (customerId) {
      // Logged-in user with customer record
      cart = await CartModel.findOne({ customer_id: customerId });

      if (!cart) {
        cart = new CartModel({
          customer_id: customerId,
          items: [],
        });
      }
    } else if (session_id) {
      // Non-logged-in user or logged-in without customer record
      cart = await CartModel.findOne({ session_id });

      if (!cart) {
        cart = new CartModel({
          session_id,
          items: [],
        });
      }
    } else {
      return NextResponse.json(
        {
          success: false,
          error: { message: "Session ID required for non-logged-in users" },
        },
        { status: 400 },
      );
    }

    // Check if item already exists in cart
    const existingItemIndex = cart.items.findIndex(
      (item: any) => item.product_variant_id.toString() === product_variant_id,
    );

    if (existingItemIndex > -1) {
      // Update quantity
      cart.items[existingItemIndex].quantity += quantity;
    } else {
      // Add new item
      cart.items.push({
        product_variant_id,
        product_id,
        quantity,
        selected_attributes: selected_attributes || [],
      });
    }

    await cart.save();

    // Populate and return updated cart
    const updatedCart = await CartModel.findById(cart._id)
      .populate({
        path: "items.product_variant_id",
        model: ProductVariantModel,
      })
      .populate({
        path: "items.product_id",
        model: ProductModel,
        populate: [
          { path: "category_id", model: "Category" },
          { path: "brand", model: "Brand" },
        ],
      })
      .lean();

    return NextResponse.json({
      success: true,
      data: {
        cart: updatedCart,
        message: "Item added to cart successfully",
      },
    });
  } catch (error: any) {
    console.error("Error adding to cart:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          message: error.message || "Failed to add item to cart",
        },
      },
      { status: 500 },
    );
  }
}

// PUT - Update cart item quantity
export async function PUT(request: NextRequest) {
  try {
    await connectToDatabase();
    const session = await getServerSession(authOptions);
    const body = await request.json();
    const { product_variant_id, quantity, session_id } = body;

    if (!product_variant_id || quantity === undefined) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: "Missing required fields: product_variant_id or quantity",
          },
        },
        { status: 400 },
      );
    }

    let cart;
    let customerId = null;

    // Find customer by phone number if session exists
    if (session?.user?.phone) {
      const customer = await CustomerModel.findOne({
        phone: session.user.phone,
      }).select("_id");

      if (customer) {
        customerId = customer._id;
      }
    }

    if (customerId) {
      cart = await CartModel.findOne({ customer_id: customerId });
    } else if (session_id) {
      cart = await CartModel.findOne({ session_id });
    }

    if (!cart) {
      return NextResponse.json(
        {
          success: false,
          error: { message: "Cart not found" },
        },
        { status: 404 },
      );
    }

    const itemIndex = cart.items.findIndex(
      (item: any) => item.product_variant_id.toString() === product_variant_id,
    );

    if (itemIndex === -1) {
      return NextResponse.json(
        {
          success: false,
          error: { message: "Item not found in cart" },
        },
        { status: 404 },
      );
    }

    if (quantity <= 0) {
      // Remove item if quantity is 0 or less
      cart.items.splice(itemIndex, 1);
    } else {
      // Update quantity
      cart.items[itemIndex].quantity = quantity;
    }

    await cart.save();

    // Populate and return updated cart
    const updatedCart = await CartModel.findById(cart._id)
      .populate({
        path: "items.product_variant_id",
        model: ProductVariantModel,
      })
      .populate({
        path: "items.product_id",
        model: ProductModel,
        populate: [
          { path: "category_id", model: "Category" },
          { path: "brand", model: "Brand" },
        ],
      })
      .lean();

    return NextResponse.json({
      success: true,
      data: {
        cart: updatedCart,
        message: "Cart updated successfully",
      },
    });
  } catch (error: any) {
    console.error("Error updating cart:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          message: error.message || "Failed to update cart",
        },
      },
      { status: 500 },
    );
  }
}

// DELETE - Remove item from cart
export async function DELETE(request: NextRequest) {
  try {
    await connectToDatabase();
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);
    const product_variant_id = searchParams.get("product_variant_id");
    const session_id = searchParams.get("session_id");

    if (!product_variant_id) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: "Missing required field: product_variant_id",
          },
        },
        { status: 400 },
      );
    }

    let cart;
    let customerId = null;

    // Find customer by phone number if session exists
    if (session?.user?.phone) {
      const customer = await CustomerModel.findOne({
        phone: session.user.phone,
      }).select("_id");

      if (customer) {
        customerId = customer._id;
      }
    }

    if (customerId) {
      cart = await CartModel.findOne({ customer_id: customerId });
    } else if (session_id) {
      cart = await CartModel.findOne({ session_id });
    }

    if (!cart) {
      return NextResponse.json(
        {
          success: false,
          error: { message: "Cart not found" },
        },
        { status: 404 },
      );
    }

    cart.items = cart.items.filter(
      (item: any) => item.product_variant_id.toString() !== product_variant_id,
    );

    await cart.save();

    // Populate and return updated cart
    const updatedCart = await CartModel.findById(cart._id)
      .populate({
        path: "items.product_variant_id",
        model: ProductVariantModel,
      })
      .populate({
        path: "items.product_id",
        model: ProductModel,
        populate: [
          { path: "category_id", model: "Category" },
          { path: "brand", model: "Brand" },
        ],
      })
      .lean();

    return NextResponse.json({
      success: true,
      data: {
        cart: updatedCart,
        message: "Item removed from cart successfully",
      },
    });
  } catch (error: any) {
    console.error("Error removing from cart:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          message: error.message || "Failed to remove item from cart",
        },
      },
      { status: 500 },
    );
  }
}
