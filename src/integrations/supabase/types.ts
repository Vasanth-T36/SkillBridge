export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          code: string
          description: string
          icon: string
          id: string
          meta: Json
          title: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          code: string
          description?: string
          icon?: string
          id?: string
          meta?: Json
          title: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          code?: string
          description?: string
          icon?: string
          id?: string
          meta?: Json
          title?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          applicant_id: string
          created_at: string
          id: string
          owner_id: string
          project_id: string
          proposal: string
          status: Database["public"]["Enums"]["application_status"]
          updated_at: string
        }
        Insert: {
          applicant_id: string
          created_at?: string
          id?: string
          owner_id: string
          project_id: string
          proposal?: string
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
        }
        Update: {
          applicant_id?: string
          created_at?: string
          id?: string
          owner_id?: string
          project_id?: string
          proposal?: string
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_applicant_id_fkey"
            columns: ["applicant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          user_id: string
        }
        Insert: {
          comment_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comment_reports: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          reason: string
          reporter_id: string
          status: Database["public"]["Enums"]["report_status"]
        }
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          reason: string
          reporter_id: string
          status?: Database["public"]["Enums"]["report_status"]
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          reason?: string
          reporter_id?: string
          status?: Database["public"]["Enums"]["report_status"]
        }
        Relationships: [
          {
            foreignKeyName: "comment_reports_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          is_deleted: boolean
          likes_count: number
          parent_id: string | null
          post_id: string
          updated_at: string
        }
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          is_deleted?: boolean
          likes_count?: number
          parent_id?: string | null
          post_id: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          is_deleted?: boolean
          likes_count?: number
          parent_id?: string | null
          post_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          kind: string
          meta: Json
          project_id: string | null
          reason: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          kind: string
          meta?: Json
          project_id?: string | null
          reason?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          kind?: string
          meta?: Json
          project_id?: string | null
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_transactions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          link: string | null
          read: boolean
          title: string
          user_id: string
        }
        Insert: {
          body?: string
          created_at?: string
          id?: string
          kind: string
          link?: string | null
          read?: boolean
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_media: {
        Row: {
          created_at: string
          height: number | null
          id: string
          media_type: Database["public"]["Enums"]["media_kind"]
          position: number
          post_id: string
          storage_path: string
          width: number | null
        }
        Insert: {
          created_at?: string
          height?: number | null
          id?: string
          media_type?: Database["public"]["Enums"]["media_kind"]
          position?: number
          post_id: string
          storage_path: string
          width?: number | null
        }
        Update: {
          created_at?: string
          height?: number | null
          id?: string
          media_type?: Database["public"]["Enums"]["media_kind"]
          position?: number
          post_id?: string
          storage_path?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "post_media_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_reports: {
        Row: {
          created_at: string
          id: string
          post_id: string
          reason: string
          reporter_id: string
          status: Database["public"]["Enums"]["report_status"]
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          reason: string
          reporter_id: string
          status?: Database["public"]["Enums"]["report_status"]
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          reason?: string
          reporter_id?: string
          status?: Database["public"]["Enums"]["report_status"]
        }
        Relationships: [
          {
            foreignKeyName: "post_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          achievement_id: string | null
          author_id: string
          comments_count: number
          content: string
          created_at: string
          edited_at: string | null
          id: string
          is_deleted: boolean
          kind: Database["public"]["Enums"]["post_kind"]
          likes_count: number
          link_description: string | null
          link_image_url: string | null
          link_title: string | null
          link_url: string | null
          pinned: boolean
          project_id: string | null
          updated_at: string
          visibility: Database["public"]["Enums"]["post_visibility"]
        }
        Insert: {
          achievement_id?: string | null
          author_id: string
          comments_count?: number
          content?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          is_deleted?: boolean
          kind?: Database["public"]["Enums"]["post_kind"]
          likes_count?: number
          link_description?: string | null
          link_image_url?: string | null
          link_title?: string | null
          link_url?: string | null
          pinned?: boolean
          project_id?: string | null
          updated_at?: string
          visibility?: Database["public"]["Enums"]["post_visibility"]
        }
        Update: {
          achievement_id?: string | null
          author_id?: string
          comments_count?: number
          content?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          is_deleted?: boolean
          kind?: Database["public"]["Enums"]["post_kind"]
          likes_count?: number
          link_description?: string | null
          link_image_url?: string | null
          link_title?: string | null
          link_url?: string | null
          pinned?: boolean
          project_id?: string | null
          updated_at?: string
          visibility?: Database["public"]["Enums"]["post_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "posts_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          college: string | null
          created_at: string
          credits: number
          degree: string | null
          department: string | null
          full_name: string
          id: string
          portfolio: Json
          reputation: number
          skills: string[]
          updated_at: string
          year: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          college?: string | null
          created_at?: string
          credits?: number
          degree?: string | null
          department?: string | null
          full_name?: string
          id: string
          portfolio?: Json
          reputation?: number
          skills?: string[]
          updated_at?: string
          year?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          college?: string | null
          created_at?: string
          credits?: number
          degree?: string | null
          department?: string | null
          full_name?: string
          id?: string
          portfolio?: Json
          reputation?: number
          skills?: string[]
          updated_at?: string
          year?: string | null
        }
        Relationships: []
      }
      project_attachments: {
        Row: {
          created_at: string
          file_name: string
          file_size: number
          file_type: string
          id: string
          kind: string
          owner_id: string
          project_id: string
          storage_path: string
        }
        Insert: {
          created_at?: string
          file_name: string
          file_size?: number
          file_type: string
          id?: string
          kind?: string
          owner_id: string
          project_id: string
          storage_path: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_size?: number
          file_type?: string
          id?: string
          kind?: string
          owner_id?: string
          project_id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_attachments_owner_profile_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_attachments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_members: {
        Row: {
          id: string
          joined_at: string
          project_id: string
          role: string
          user_id: string
        }
        Insert: {
          id?: string
          joined_at?: string
          project_id: string
          role?: string
          user_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          project_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_members_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          category: string
          completed_at: string | null
          cover_image_url: string | null
          created_at: string
          credits: number
          description: string
          difficulty: Database["public"]["Enums"]["project_difficulty"]
          duration: string
          id: string
          owner_id: string
          roles: string[]
          skills: string[]
          status: Database["public"]["Enums"]["project_status"]
          summary: string
          team_size: number
          tech_stack: string[]
          title: string
          updated_at: string
          workspace_frozen: boolean
        }
        Insert: {
          category?: string
          completed_at?: string | null
          cover_image_url?: string | null
          created_at?: string
          credits?: number
          description?: string
          difficulty?: Database["public"]["Enums"]["project_difficulty"]
          duration?: string
          id?: string
          owner_id: string
          roles?: string[]
          skills?: string[]
          status?: Database["public"]["Enums"]["project_status"]
          summary: string
          team_size?: number
          tech_stack?: string[]
          title: string
          updated_at?: string
          workspace_frozen?: boolean
        }
        Update: {
          category?: string
          completed_at?: string | null
          cover_image_url?: string | null
          created_at?: string
          credits?: number
          description?: string
          difficulty?: Database["public"]["Enums"]["project_difficulty"]
          duration?: string
          id?: string
          owner_id?: string
          roles?: string[]
          skills?: string[]
          status?: Database["public"]["Enums"]["project_status"]
          summary?: string
          team_size?: number
          tech_stack?: string[]
          title?: string
          updated_at?: string
          workspace_frozen?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "projects_owner_profile_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      recent_searches: {
        Row: {
          created_at: string
          id: string
          kind: string
          query: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          query: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          query?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recent_searches_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          created_at: string
          feedback: string
          id: string
          project_id: string
          rating: number
          reviewee_id: string
          reviewer_id: string
          tags: string[]
        }
        Insert: {
          created_at?: string
          feedback?: string
          id?: string
          project_id: string
          rating: number
          reviewee_id: string
          reviewer_id: string
          tags?: string[]
        }
        Update: {
          created_at?: string
          feedback?: string
          id?: string
          project_id?: string
          rating?: number
          reviewee_id?: string
          reviewer_id?: string
          tags?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "reviews_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_reviewee_id_fkey"
            columns: ["reviewee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_posts: {
        Row: {
          post_id: string
          saved_at: string
          user_id: string
        }
        Insert: {
          post_id: string
          saved_at?: string
          user_id: string
        }
        Update: {
          post_id?: string
          saved_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_posts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      search_events: {
        Row: {
          created_at: string
          event: string
          id: string
          query: string | null
          target_id: string | null
          target_type: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          event: string
          id?: string
          query?: string | null
          target_id?: string | null
          target_type: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event?: string
          id?: string
          query?: string | null
          target_id?: string | null
          target_type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "search_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_activity: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          kind: string
          meta: Json
          project_id: string
          summary: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          kind: string
          meta?: Json
          project_id: string
          summary: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          meta?: Json
          project_id?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_activity_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_activity_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_announcements: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          pinned: boolean
          project_id: string
          title: string
          updated_at: string
        }
        Insert: {
          author_id: string
          body?: string
          created_at?: string
          id?: string
          pinned?: boolean
          project_id: string
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          pinned?: boolean
          project_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_announcements_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_announcements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_files: {
        Row: {
          created_at: string
          file_name: string
          file_size: number
          file_type: string
          id: string
          project_id: string
          storage_path: string
          uploaded_by: string
        }
        Insert: {
          created_at?: string
          file_name: string
          file_size?: number
          file_type?: string
          id?: string
          project_id: string
          storage_path: string
          uploaded_by: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_size?: number
          file_type?: string
          id?: string
          project_id?: string
          storage_path?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_files_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_files_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_messages: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          project_id: string
        }
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          project_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_messages_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_messages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_tasks: {
        Row: {
          assignee_id: string | null
          created_at: string
          created_by: string
          description: string
          due_date: string | null
          id: string
          position: number
          priority: Database["public"]["Enums"]["task_priority"]
          project_id: string
          status: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at: string
        }
        Insert: {
          assignee_id?: string | null
          created_at?: string
          created_by: string
          description?: string
          due_date?: string | null
          id?: string
          position?: number
          priority?: Database["public"]["Enums"]["task_priority"]
          project_id: string
          status?: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at?: string
        }
        Update: {
          assignee_id?: string | null
          created_at?: string
          created_by?: string
          description?: string
          due_date?: string | null
          id?: string
          position?: number
          priority?: Database["public"]["Enums"]["task_priority"]
          project_id?: string
          status?: Database["public"]["Enums"]["task_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      achievement_search_doc: {
        Args: { _description: string; _title: string }
        Returns: unknown
      }
      award_credits: {
        Args: {
          _amount: number
          _kind: string
          _project_id: string
          _reason: string
          _user_id: string
        }
        Returns: undefined
      }
      check_user_achievements: {
        Args: { _user_id: string }
        Returns: undefined
      }
      complete_project: {
        Args: { _project_id: string }
        Returns: {
          category: string
          completed_at: string | null
          cover_image_url: string | null
          created_at: string
          credits: number
          description: string
          difficulty: Database["public"]["Enums"]["project_difficulty"]
          duration: string
          id: string
          owner_id: string
          roles: string[]
          skills: string[]
          status: Database["public"]["Enums"]["project_status"]
          summary: string
          team_size: number
          tech_stack: string[]
          title: string
          updated_at: string
          workspace_frozen: boolean
        }
        SetofOptions: {
          from: "*"
          to: "projects"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      count_followers: { Args: { _user_id: string }; Returns: number }
      count_following: { Args: { _user_id: string }; Returns: number }
      is_project_owner: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
      is_project_teammate: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
      post_search_doc: { Args: { _content: string }; Returns: unknown }
      profile_search_doc: {
        Args: {
          _bio: string
          _college: string
          _department: string
          _full_name: string
          _skills: string[]
        }
        Returns: unknown
      }
      project_search_doc: {
        Args: {
          _category: string
          _description: string
          _skills: string[]
          _summary: string
          _tech: string[]
          _title: string
        }
        Returns: unknown
      }
      recompute_reputation: { Args: { _user_id: string }; Returns: number }
      record_search: {
        Args: { _kind: string; _query: string }
        Returns: undefined
      }
      search_achievements: {
        Args: { _limit?: number; _offset?: number; _q: string }
        Returns: {
          code: string
          description: string
          icon: string
          id: string
          rank: number
          title: string
          total: number
          unlocked_at: string
          user_avatar: string
          user_id: string
          user_name: string
        }[]
      }
      search_autocomplete: {
        Args: { _limit_per_kind?: number; _q: string }
        Returns: {
          avatar_url: string
          id: string
          kind: string
          label: string
          rank: number
          sublabel: string
        }[]
      }
      search_colleges: {
        Args: { _limit?: number; _offset?: number; _q: string }
        Returns: {
          name: string
          project_count: number
          student_count: number
          total: number
        }[]
      }
      search_posts: {
        Args: {
          _kind?: string
          _limit?: number
          _offset?: number
          _q: string
          _sort?: string
        }
        Returns: {
          author_avatar: string
          author_college: string
          author_id: string
          author_name: string
          comments_count: number
          content: string
          created_at: string
          id: string
          kind: string
          likes_count: number
          rank: number
          total: number
        }[]
      }
      search_projects: {
        Args: {
          _category?: string
          _difficulty?: string
          _limit?: number
          _min_credits?: number
          _offset?: number
          _q: string
          _skills?: string[]
          _sort?: string
          _status?: string
          _tech?: string[]
        }
        Returns: {
          category: string
          cover_image_url: string
          created_at: string
          credits: number
          difficulty: string
          id: string
          owner_avatar: string
          owner_college: string
          owner_id: string
          owner_name: string
          rank: number
          skills: string[]
          status: string
          summary: string
          tech_stack: string[]
          title: string
          total: number
        }[]
      }
      search_skills: {
        Args: { _limit?: number; _offset?: number; _q: string }
        Returns: {
          name: string
          people_count: number
          project_count: number
          total: number
        }[]
      }
      search_students: {
        Args: {
          _college?: string
          _department?: string
          _limit?: number
          _min_credits?: number
          _min_reputation?: number
          _offset?: number
          _q: string
          _skills?: string[]
          _sort?: string
          _year?: string
        }
        Returns: {
          avatar_url: string
          bio: string
          college: string
          credits: number
          department: string
          full_name: string
          id: string
          rank: number
          reputation: number
          skills: string[]
          total: number
          year: string
        }[]
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      submit_review: {
        Args: {
          _feedback: string
          _project_id: string
          _rating: number
          _reviewee_id: string
          _tags: string[]
        }
        Returns: {
          created_at: string
          feedback: string
          id: string
          project_id: string
          rating: number
          reviewee_id: string
          reviewer_id: string
          tags: string[]
        }
        SetofOptions: {
          from: "*"
          to: "reviews"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      suggested_people: {
        Args: { _limit?: number }
        Returns: {
          avatar_url: string
          college: string
          department: string
          full_name: string
          id: string
          mutual_follows: number
          reputation: number
          same_college: boolean
          score: number
          shared_skills: number
          skills: string[]
          year: string
        }[]
      }
      suggested_projects: {
        Args: { _limit?: number }
        Returns: {
          category: string
          cover_image_url: string
          created_at: string
          credits: number
          id: string
          owner_avatar: string
          owner_college: string
          owner_id: string
          owner_name: string
          score: number
          shared_skills: number
          skills: string[]
          status: string
          summary: string
          tech_stack: string[]
          title: string
        }[]
      }
      trending_posts: {
        Args: { _days?: number; _limit?: number }
        Returns: {
          author_avatar: string
          author_college: string
          author_id: string
          author_name: string
          comments_count: number
          content: string
          created_at: string
          id: string
          kind: string
          likes_count: number
          score: number
        }[]
      }
      trending_projects: {
        Args: { _days?: number; _limit?: number }
        Returns: {
          category: string
          cover_image_url: string
          created_at: string
          credits: number
          id: string
          owner_avatar: string
          owner_college: string
          owner_id: string
          owner_name: string
          score: number
          skills: string[]
          status: string
          summary: string
          tech_stack: string[]
          title: string
        }[]
      }
      trending_technologies: {
        Args: { _days?: number; _limit?: number }
        Returns: {
          growth_score: number
          name: string
          project_count: number
        }[]
      }
      unaccent: { Args: { "": string }; Returns: string }
      unlock_achievement: {
        Args: {
          _code: string
          _description: string
          _icon: string
          _title: string
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      application_status: "Pending" | "Accepted" | "Rejected" | "Withdrawn"
      media_kind: "image" | "video"
      post_kind:
        | "text"
        | "image"
        | "video"
        | "link"
        | "project"
        | "achievement"
        | "project_completed"
        | "milestone"
      post_visibility: "public" | "followers" | "private"
      project_difficulty: "Beginner" | "Intermediate" | "Advanced"
      project_status: "Open" | "In Progress" | "Completed"
      report_status: "open" | "reviewed" | "dismissed"
      task_priority: "Low" | "Medium" | "High" | "Urgent"
      task_status: "Backlog" | "To Do" | "In Progress" | "Done"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      application_status: ["Pending", "Accepted", "Rejected", "Withdrawn"],
      media_kind: ["image", "video"],
      post_kind: [
        "text",
        "image",
        "video",
        "link",
        "project",
        "achievement",
        "project_completed",
        "milestone",
      ],
      post_visibility: ["public", "followers", "private"],
      project_difficulty: ["Beginner", "Intermediate", "Advanced"],
      project_status: ["Open", "In Progress", "Completed"],
      report_status: ["open", "reviewed", "dismissed"],
      task_priority: ["Low", "Medium", "High", "Urgent"],
      task_status: ["Backlog", "To Do", "In Progress", "Done"],
    },
  },
} as const
