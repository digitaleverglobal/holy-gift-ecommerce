import mongoose from "mongoose";
import {
  OrderNoteModel,
  OrderNoteHelper,
  NOTE_TYPES,
  NOTE_STATUS,
} from "../schema/noteSchema";
import type {
  CreateOrderNoteRequest,
  UpdateOrderNoteRequest,
  OrderNotesQuery,
  IOrderNotePopulated,
} from "../types/noteTypes";

export class OrderNoteService {
  /**
   * Create a new order note
   */
  static async createNote(
    data: CreateOrderNoteRequest,
    userId: string
  ): Promise<IOrderNotePopulated> {
    const noteData = {
      ...data,
      created_by: new mongoose.Types.ObjectId(userId),
      status: data.status || "active",
    };

    const note = await OrderNoteModel.create(noteData);
    return await this.populateNote(note);
  }

  /**
   * Get notes for a specific order with filtering and pagination
   */
  static async getOrderNotes(query: OrderNotesQuery): Promise<{
    notes: IOrderNotePopulated[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  }> {
    const {
      order_id,
      note_type,
      status = "active",
      created_by,
      search,
      date_from,
      date_to,
      page = 1,
      limit = 20,
      sort_by = "createdAt",
      sort_order = "desc",
    } = query;

    // Build filter query
    const filter: any = {
      order_id: new mongoose.Types.ObjectId(order_id),
      status: status,
    };

    if (note_type) filter.note_type = note_type;
    if (created_by) filter.created_by = new mongoose.Types.ObjectId(created_by);

    // Date range filter
    if (date_from || date_to) {
      filter.createdAt = {};
      if (date_from) filter.createdAt.$gte = new Date(date_from);
      if (date_to) filter.createdAt.$lte = new Date(date_to);
    }

    // Text search
    if (search) {
      filter.content = { $regex: search, $options: "i" };
    }

    // Count total documents
    const total = await OrderNoteModel.countDocuments(filter);

    // Build sort object
    const sort: any = {};
    sort[sort_by] = sort_order === "asc" ? 1 : -1;

    // Execute query with pagination
    const skip = (page - 1) * limit;
    const notes = await OrderNoteModel.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("created_by", "name email avatar")
      .populate("updated_by", "name email avatar")
      .lean()
      .exec();

    const populatedNotes = notes.map((note) =>
      this.transformToPopulated(note as any)
    );

    return {
      notes: populatedNotes,
      total,
      page,
      limit,
      hasMore: skip + notes.length < total,
    };
  }

  /**
   * Get a single note by ID
   */
  static async getNoteById(
    noteId: string
  ): Promise<IOrderNotePopulated | null> {
    const note = await OrderNoteModel.findById(noteId)
      .populate("created_by", "name email avatar")
      .populate("updated_by", "name email avatar")
      .lean()
      .exec();

    if (!note) return null;
    return this.transformToPopulated(note as any);
  }

  /**
   * Update an existing note
   */
  static async updateNote(
    noteId: string,
    updates: UpdateOrderNoteRequest,
    userId: string
  ): Promise<IOrderNotePopulated | null> {
    const updateData = {
      ...updates,
      updated_by: new mongoose.Types.ObjectId(userId),
    };

    const note = await OrderNoteModel.findByIdAndUpdate(noteId, updateData, {
      new: true,
    })
      .populate("created_by", "name email avatar")
      .populate("updated_by", "name email avatar")
      .lean()
      .exec();

    if (!note) return null;
    return this.transformToPopulated(note as any);
  }

  /**
   * Archive a note (soft delete)
   */
  static async archiveNote(noteId: string, userId: string): Promise<boolean> {
    const result = await OrderNoteModel.findByIdAndUpdate(noteId, {
      status: "archived",
      archived_at: new Date(),
      updated_by: new mongoose.Types.ObjectId(userId),
    });

    return !!result;
  }

  /**
   * Mark a note as resolved
   */
  static async resolveNote(noteId: string, userId: string): Promise<boolean> {
    const result = await OrderNoteModel.findByIdAndUpdate(noteId, {
      resolved_at: new Date(),
      status: "archived",
      updated_by: new mongoose.Types.ObjectId(userId),
    });

    return !!result;
  }

  /**
   * Delete a note permanently
   */
  static async deleteNote(noteId: string): Promise<boolean> {
    const result = await OrderNoteModel.findByIdAndUpdate(noteId, {
      status: "deleted",
    });

    return !!result;
  }

  /**
   * Get notes summary for an order
   */
  static async getOrderNotesSummary(orderId: string): Promise<{
    summary: Array<{
      note_type: string;
      count: number;
      latest: string;
    }>;
    total_notes: number;
  }> {
    const summary = await OrderNoteHelper.getOrderNotesSummary(orderId);

    const aggregateStats = await OrderNoteModel.aggregate([
      {
        $match: {
          order_id: new mongoose.Types.ObjectId(orderId),
          status: "active",
        },
      },
      {
        $group: {
          _id: null,
          total_notes: { $sum: 1 },
        },
      },
    ]);

    const stats = aggregateStats[0] || {
      total_notes: 0,
    };

    return {
      summary,
      ...stats,
    };
  }

  /**
   * Search notes across multiple orders
   */
  static async searchNotes(
    searchTerm: string,
    options: {
      order_ids?: string[];
      note_types?: string[];
      limit?: number;
    } = {}
  ): Promise<IOrderNotePopulated[]> {
    const { order_ids, note_types, limit = 50 } = options;

    const filter: any = {
      status: "active",
      content: { $regex: searchTerm, $options: "i" },
    };

    if (order_ids && order_ids.length > 0) {
      filter.order_id = {
        $in: order_ids.map((id) => new mongoose.Types.ObjectId(id)),
      };
    }

    if (note_types && note_types.length > 0) {
      filter.note_type = { $in: note_types };
    }

    const notes = await OrderNoteModel.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("created_by", "name email avatar")
      .populate("updated_by", "name email avatar")
      .lean()
      .exec();

    return notes.map((note) => this.transformToPopulated(note as any));
  }

  /**
   * Helper method to populate a note
   */
  private static async populateNote(note: any): Promise<IOrderNotePopulated> {
    const populatedNote = await OrderNoteModel.findById(note._id)
      .populate("created_by", "name email avatar")
      .populate("updated_by", "name email avatar")
      .lean()
      .exec();

    return this.transformToPopulated(populatedNote as any);
  }

  /**
   * Transform a mongoose document to IOrderNotePopulated
   */
  private static transformToPopulated(note: any): IOrderNotePopulated {
    return {
      _id: note._id.toString(),
      order_id: note.order_id.toString(),
      note_type: note.note_type,
      content: note.content,
      status: note.status,
      created_by: note.created_by._id?.toString() || note.created_by.toString(),
      updated_by:
        note.updated_by?._id?.toString() || note.updated_by?.toString(),
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt.toISOString(),
      creator: {
        _id: note.created_by._id?.toString() || note.created_by.toString(),
        name: note.created_by.name || "Unknown User",
        email: note.created_by.email,
        avatar: note.created_by.avatar,
      },
      updater: note.updated_by
        ? {
            _id: note.updated_by._id?.toString() || note.updated_by.toString(),
            name: note.updated_by.name || "Unknown User",
            email: note.updated_by.email,
            avatar: note.updated_by.avatar,
          }
        : undefined,
    };
  }

  /**
   * Convenience methods for creating specific note types
   */
  static async createOrderNote(
    orderId: string,
    content: string,
    userId: string
  ) {
    return OrderNoteHelper.createOrderNote({
      order_id: orderId,
      content,
      created_by: userId,
    });
  }

  static async createStaffNote(
    orderId: string,
    content: string,
    userId: string
  ) {
    return OrderNoteHelper.createStaffNote({
      order_id: orderId,
      content,
      created_by: userId,
    });
  }

  static async createPackagingNote(
    orderId: string,
    content: string,
    userId: string
  ) {
    return OrderNoteHelper.createPackagingNote({
      order_id: orderId,
      content,
      created_by: userId,
    });
  }

  static async createCustomerNote(
    orderId: string,
    content: string,
    userId: string
  ) {
    return OrderNoteHelper.createCustomerNote({
      order_id: orderId,
      content,
      created_by: userId,
    });
  }

  static async createStatusNote(
    orderId: string,
    content: string,
    userId: string
  ) {
    return OrderNoteHelper.createStatusNote({
      order_id: orderId,
      content,
      created_by: userId,
    });
  }

  static async createSystemNote(
    orderId: string,
    content: string,
    userId: string
  ) {
    return OrderNoteHelper.createSystemNote({
      order_id: orderId,
      content,
      created_by: userId,
    });
  }
}
