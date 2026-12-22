
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "brands": {
                  Row: {
                    "created_at": string,"description_en": string,"description_id": string,"id": string,"is_active": boolean,"logo_path": string | null,"name": string,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description_en"?: string,"description_id"?: string,"id"?: string,"is_active"?: boolean,"logo_path"?: string | null,"name": string,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description_en"?: string,"description_id"?: string,"id"?: string,"is_active"?: boolean,"logo_path"?: string | null,"name"?: string,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"categories": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"id": string,"image_path": string | null,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"id"?: string,"image_path"?: string | null,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"id"?: string,"image_path"?: string | null,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"category_translations": {
                  Row: {
                    "category_id": string,"description": string,"id": string,"locale": Database["public"]['Enums']["app_locale"],"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"description"?: string,"id"?: string,"locale": Database["public"]['Enums']["app_locale"],"name": string
                  }
                  Update: {
                    "category_id"?: string,"description"?: string,"id"?: string,"locale"?: Database["public"]['Enums']["app_locale"],"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "category_translations_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "category_translations_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "category_overview"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "company_name": string,"country": string,"created_at": string,"email": string,"email_normalized": string | null,"full_name": string,"id": string,"phone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_name": string,"country": string,"created_at"?: string,"email": string,"email_normalized"?: never,"full_name": string,"id"?: string,"phone": string,"updated_at"?: string
                  }
                  Update: {
                    "company_name"?: string,"country"?: string,"created_at"?: string,"email"?: string,"email_normalized"?: never,"full_name"?: string,"id"?: string,"phone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"inquiries": {
                  Row: {
                    "assigned_at": string | null,"assigned_to": string | null,"contact_company": string,"contact_country": string,"contact_email": string,"contact_name": string,"contact_phone": string,"customer_id": string,"id": string,"inquiry_number": string,"items_signature": string,"locale": Database["public"]['Enums']["app_locale"],"message": string,"privacy_consent_at": string,"status": Database["public"]['Enums']["inquiry_status"],"submission_key": string,"submitted_at": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_at"?: string | null,"assigned_to"?: string | null,"contact_company": string,"contact_country": string,"contact_email": string,"contact_name": string,"contact_phone": string,"customer_id": string,"id"?: string,"inquiry_number"?: string,"items_signature": string,"locale"?: Database["public"]['Enums']["app_locale"],"message"?: string,"privacy_consent_at": string,"status"?: Database["public"]['Enums']["inquiry_status"],"submission_key": string,"submitted_at"?: string,"updated_at"?: string
                  }
                  Update: {
                    "assigned_at"?: string | null,"assigned_to"?: string | null,"contact_company"?: string,"contact_country"?: string,"contact_email"?: string,"contact_name"?: string,"contact_phone"?: string,"customer_id"?: string,"id"?: string,"inquiry_number"?: string,"items_signature"?: string,"locale"?: Database["public"]['Enums']["app_locale"],"message"?: string,"privacy_consent_at"?: string,"status"?: Database["public"]['Enums']["inquiry_status"],"submission_key"?: string,"submitted_at"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inquiries_assigned_to_fkey"
      columns: ["assigned_to"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiries_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customer_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiries_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"inquiry_follow_ups": {
                  Row: {
                    "author_id": string | null,"completed_at": string | null,"created_at": string,"id": string,"inquiry_id": string,"scheduled_at": string,"summary": string,"type": Database["public"]['Enums']["follow_up_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"id"?: string,"inquiry_id": string,"scheduled_at": string,"summary": string,"type": Database["public"]['Enums']["follow_up_type"]
                  }
                  Update: {
                    "author_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"id"?: string,"inquiry_id"?: string,"scheduled_at"?: string,"summary"?: string,"type"?: Database["public"]['Enums']["follow_up_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "inquiry_follow_ups_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiry_follow_ups_inquiry_id_fkey"
      columns: ["inquiry_id"]
isOneToOne: false
      referencedRelation: "inquiries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiry_follow_ups_inquiry_id_fkey"
      columns: ["inquiry_id"]
isOneToOne: false
      referencedRelation: "inquiry_overview"
      referencedColumns: ["id"]
    }
                  ]
                },"inquiry_internal_notes": {
                  Row: {
                    "author_id": string | null,"body": string,"created_at": string,"id": string,"inquiry_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"created_at"?: string,"id"?: string,"inquiry_id": string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"created_at"?: string,"id"?: string,"inquiry_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inquiry_internal_notes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiry_internal_notes_inquiry_id_fkey"
      columns: ["inquiry_id"]
isOneToOne: false
      referencedRelation: "inquiries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiry_internal_notes_inquiry_id_fkey"
      columns: ["inquiry_id"]
isOneToOne: false
      referencedRelation: "inquiry_overview"
      referencedColumns: ["id"]
    }
                  ]
                },"inquiry_items": {
                  Row: {
                    "currency": string,"id": string,"inquiry_id": string,"product_id": string | null,"product_name_en": string,"product_name_id": string,"quantity": number,"sku_snapshot": string,"unit_price_snapshot": number
                  }
                  ComputedFields: never
                  Insert: {
                    "currency"?: string,"id"?: string,"inquiry_id": string,"product_id"?: string | null,"product_name_en": string,"product_name_id": string,"quantity": number,"sku_snapshot": string,"unit_price_snapshot": number
                  }
                  Update: {
                    "currency"?: string,"id"?: string,"inquiry_id"?: string,"product_id"?: string | null,"product_name_en"?: string,"product_name_id"?: string,"quantity"?: number,"sku_snapshot"?: string,"unit_price_snapshot"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "inquiry_items_inquiry_id_fkey"
      columns: ["inquiry_id"]
isOneToOne: false
      referencedRelation: "inquiries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiry_items_inquiry_id_fkey"
      columns: ["inquiry_id"]
isOneToOne: false
      referencedRelation: "inquiry_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiry_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiry_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"inquiry_status_history": {
                  Row: {
                    "changed_by": string | null,"created_at": string,"description": string | null,"id": string,"inquiry_id": string,"new_status": Database["public"]['Enums']["inquiry_status"],"previous_status": Database["public"]['Enums']["inquiry_status"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_by"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"inquiry_id": string,"new_status": Database["public"]['Enums']["inquiry_status"],"previous_status"?: Database["public"]['Enums']["inquiry_status"] | null
                  }
                  Update: {
                    "changed_by"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"inquiry_id"?: string,"new_status"?: Database["public"]['Enums']["inquiry_status"],"previous_status"?: Database["public"]['Enums']["inquiry_status"] | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "inquiry_status_history_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiry_status_history_inquiry_id_fkey"
      columns: ["inquiry_id"]
isOneToOne: false
      referencedRelation: "inquiries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiry_status_history_inquiry_id_fkey"
      columns: ["inquiry_id"]
isOneToOne: false
      referencedRelation: "inquiry_overview"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "created_at": string,"data": NonNullable<Json>,"id": string,"inquiry_id": string | null,"read_at": string | null,"type": Database["public"]['Enums']["notification_type"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"inquiry_id"?: string | null,"read_at"?: string | null,"type": Database["public"]['Enums']["notification_type"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"inquiry_id"?: string | null,"read_at"?: string | null,"type"?: Database["public"]['Enums']["notification_type"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_inquiry_id_fkey"
      columns: ["inquiry_id"]
isOneToOne: false
      referencedRelation: "inquiries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_inquiry_id_fkey"
      columns: ["inquiry_id"]
isOneToOne: false
      referencedRelation: "inquiry_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "alt_en": string,"alt_id": string,"created_at": string,"id": string,"product_id": string,"sort_order": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_en"?: string,"alt_id"?: string,"created_at"?: string,"id"?: string,"product_id": string,"sort_order"?: number,"storage_path": string
                  }
                  Update: {
                    "alt_en"?: string,"alt_id"?: string,"created_at"?: string,"id"?: string,"product_id"?: string,"sort_order"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_specifications": {
                  Row: {
                    "id": string,"name_en": string,"name_id": string,"product_id": string,"sort_order": number,"value_en": string,"value_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"name_en": string,"name_id": string,"product_id": string,"sort_order"?: number,"value_en": string,"value_id": string
                  }
                  Update: {
                    "id"?: string,"name_en"?: string,"name_id"?: string,"product_id"?: string,"sort_order"?: number,"value_en"?: string,"value_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_specifications_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_specifications_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_translations": {
                  Row: {
                    "description": string,"highlights": (string)[],"id": string,"locale": Database["public"]['Enums']["app_locale"],"name": string,"product_id": string,"seo_description": string,"seo_title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string,"highlights"?: (string)[],"id"?: string,"locale": Database["public"]['Enums']["app_locale"],"name"?: string,"product_id": string,"seo_description"?: string,"seo_title"?: string
                  }
                  Update: {
                    "description"?: string,"highlights"?: (string)[],"id"?: string,"locale"?: Database["public"]['Enums']["app_locale"],"name"?: string,"product_id"?: string,"seo_description"?: string,"seo_title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_translations_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_translations_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "archived_at": string | null,"availability": Database["public"]['Enums']["product_availability"],"brand_id": string,"category_id": string,"created_at": string,"created_by": string | null,"currency": string,"effective_price": number | null,"id": string,"is_featured": boolean,"model": string,"promo_price": number | null,"published_at": string | null,"regular_price": number,"sku": string,"slug": string,"status": Database["public"]['Enums']["product_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"availability"?: Database["public"]['Enums']["product_availability"],"brand_id": string,"category_id": string,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"effective_price"?: never,"id"?: string,"is_featured"?: boolean,"model": string,"promo_price"?: number | null,"published_at"?: string | null,"regular_price": number,"sku": string,"slug": string,"status"?: Database["public"]['Enums']["product_status"],"updated_at"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"availability"?: Database["public"]['Enums']["product_availability"],"brand_id"?: string,"category_id"?: string,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"effective_price"?: never,"id"?: string,"is_featured"?: boolean,"model"?: string,"promo_price"?: number | null,"published_at"?: string | null,"regular_price"?: number,"sku"?: string,"slug"?: string,"status"?: Database["public"]['Enums']["product_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_brand_id_fkey"
      columns: ["brand_id"]
isOneToOne: false
      referencedRelation: "brand_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_brand_id_fkey"
      columns: ["brand_id"]
isOneToOne: false
      referencedRelation: "brands"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "category_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"id": string,"is_active": boolean,"phone": string | null,"role": Database["public"]['Enums']["user_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name": string,"id": string,"is_active"?: boolean,"phone"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"is_active"?: boolean,"phone"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rate_limit_events": {
                  Row: {
                    "bucket": string,"created_at": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bucket": string,"created_at"?: string,"id"?: string
                  }
                  Update: {
                    "bucket"?: string,"created_at"?: string,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"website_settings": {
                  Row: {
                    "address": string,"company_name": string,"default_locale": Database["public"]['Enums']["app_locale"],"description_en": string,"description_id": string,"email": string,"facebook_url": string,"id": string,"instagram_url": string,"linkedin_url": string,"logo_path": string | null,"meta_description_en": string,"meta_description_id": string,"meta_title_en": string,"meta_title_id": string,"phone": string,"singleton": boolean,"updated_at": string,"whatsapp_number": string,"youtube_url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string,"company_name": string,"default_locale"?: Database["public"]['Enums']["app_locale"],"description_en"?: string,"description_id"?: string,"email"?: string,"facebook_url"?: string,"id"?: string,"instagram_url"?: string,"linkedin_url"?: string,"logo_path"?: string | null,"meta_description_en"?: string,"meta_description_id"?: string,"meta_title_en"?: string,"meta_title_id"?: string,"phone"?: string,"singleton"?: boolean,"updated_at"?: string,"whatsapp_number"?: string,"youtube_url"?: string
                  }
                  Update: {
                    "address"?: string,"company_name"?: string,"default_locale"?: Database["public"]['Enums']["app_locale"],"description_en"?: string,"description_id"?: string,"email"?: string,"facebook_url"?: string,"id"?: string,"instagram_url"?: string,"linkedin_url"?: string,"logo_path"?: string | null,"meta_description_en"?: string,"meta_description_id"?: string,"meta_title_en"?: string,"meta_title_id"?: string,"phone"?: string,"singleton"?: boolean,"updated_at"?: string,"whatsapp_number"?: string,"youtube_url"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "brand_overview": {
                  Row: {
                    "description_en": string,"description_id": string,"id": string,"is_active": boolean,"logo_path": string | null,"name": string,"product_count": number | null,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                           "description_en"?: string | null,"description_id"?: string | null,"id"?: string | null,"is_active"?: boolean | null,"logo_path"?: string | null,"name"?: string | null,"product_count"?: never,"slug"?: string | null
                         }
                        Update: {
                           "description_en"?: string | null,"description_id"?: string | null,"id"?: string | null,"is_active"?: boolean | null,"logo_path"?: string | null,"name"?: string | null,"product_count"?: never,"slug"?: string | null
                         }
                        Relationships: [
                    
                  ]
                },"category_overview": {
                  Row: {
                    "archived_at": string | null,"description_en": string,"description_id": string,"id": string,"image_path": string | null,"name_en": string,"name_id": string,"product_count": number | null,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"customer_overview": {
                  Row: {
                    "company_name": string,"country": string,"created_at": string,"email": string,"email_normalized": string | null,"full_name": string,"id": string,"inquiry_count": number,"last_inquiry_at": string | null,"open_count": number,"phone": string,"search_text": string | null,"updated_at": string,"won_count": number
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"inquiry_activity": {
                  Row: {
                    "actor_id": string | null,"contact_company": string | null,"created_at": string | null,"detail": string | null,"id": string | null,"inquiry_id": string | null,"inquiry_number": string | null,"kind": string | null,"new_status": Database["public"]['Enums']["inquiry_status"] | null,"previous_status": Database["public"]['Enums']["inquiry_status"] | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"inquiry_overview": {
                  Row: {
                    "assigned_to": string | null,"contact_company": string,"contact_email": string,"contact_name": string,"customer_id": string,"id": string,"inquiry_number": string,"item_count": number,"search_text": string | null,"status": Database["public"]['Enums']["inquiry_status"],"submitted_at": string,"total_quantity": number,"total_value": number,"updated_at": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "inquiries_assigned_to_fkey"
      columns: ["assigned_to"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiries_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customer_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiries_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"product_catalog": {
                  Row: {
                    "availability": Database["public"]['Enums']["product_availability"],"brand_id": string,"brand_name": string,"brand_slug": string,"category_id": string,"category_name_en": string,"category_name_id": string,"category_slug": string,"created_at": string,"currency": string,"effective_price": number | null,"id": string,"image_path": string | null,"is_featured": boolean,"model": string,"name_en": string,"name_id": string,"promo_price": number | null,"published_at": string | null,"regular_price": number,"search_text": string | null,"sku": string,"slug": string,"status": Database["public"]['Enums']["product_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "products_brand_id_fkey"
      columns: ["brand_id"]
isOneToOne: false
      referencedRelation: "brand_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_brand_id_fkey"
      columns: ["brand_id"]
isOneToOne: false
      referencedRelation: "brands"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "category_overview"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "assign_inquiry":
{ Args: { "p_inquiry_id": string,"p_sales_id": string }; Returns: undefined
                           },
"change_inquiry_status":
{ Args: { "p_description"?: string,"p_inquiry_id": string,"p_status": Database["public"]['Enums']["inquiry_status"] }; Returns: undefined
                           },
"consume_rate_limit":
{ Args: { "p_bucket": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"get_staff_directory":
{ Args: Record<PropertyKey, never>; Returns: {
              "full_name": string,"id": string,"role": Database["public"]['Enums']["user_role"]
            }[]
                           },
"inquiry_analytics":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"save_category":
{ Args: { "p": Json,"p_id": string }; Returns: string
                           },
"save_product":
{ Args: { "p": Json,"p_id": string }; Returns: string
                           },
"submit_inquiry":
{ Args: { "p_company_name": string,"p_country": string,"p_email": string,"p_full_name": string,"p_items": Json,"p_locale": Database["public"]['Enums']["app_locale"],"p_message": string,"p_phone": string,"p_submission_key": string }; Returns: {
              "inquiry_id": string,"inquiry_number": string
            }[]
                           }
          }
          Enums: {
            "app_locale": "id"|"en","follow_up_type": "CALL"|"EMAIL"|"WHATSAPP"|"MEETING"|"OTHER","inquiry_status": "NEW"|"ASSIGNED"|"CONTACTED"|"QUOTED"|"WON"|"LOST"|"CLOSED","notification_type": "INQUIRY_CREATED"|"INQUIRY_ASSIGNED"|"INQUIRY_STATUS_CHANGED","product_availability": "IN_STOCK"|"LIMITED"|"PRE_ORDER"|"OUT_OF_STOCK","product_status": "DRAFT"|"PUBLISHED"|"ARCHIVED","user_role": "ADMIN"|"SALES"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "app_locale": ["id", "en"],"follow_up_type": ["CALL", "EMAIL", "WHATSAPP", "MEETING", "OTHER"],"inquiry_status": ["NEW", "ASSIGNED", "CONTACTED", "QUOTED", "WON", "LOST", "CLOSED"],"notification_type": ["INQUIRY_CREATED", "INQUIRY_ASSIGNED", "INQUIRY_STATUS_CHANGED"],"product_availability": ["IN_STOCK", "LIMITED", "PRE_ORDER", "OUT_OF_STOCK"],"product_status": ["DRAFT", "PUBLISHED", "ARCHIVED"],"user_role": ["ADMIN", "SALES"]
          }
        }
} as const
