import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AttachmentService } from '../../../core/services/attachment.service';
import { AuthService } from '../../../core/services/auth.service';
import { CommentService } from '../../../core/services/comment.service';
import {
  CollaborationEntityType,
  RecordAttachment,
  RecordComment,
} from '../../interfaces/collaboration.interface';
import { getApiErrorMessage } from '../../utils/api-error.util';
import { ModuleKey } from '../../utils/accessibility.util';

@Component({
  selector: 'app-collaboration-panel',
  imports: [CommonModule, FormsModule],
  templateUrl: './collaboration-panel.html',
  styleUrl: './collaboration-panel.scss',
})
export class CollaborationPanel implements OnChanges, OnDestroy {
  @Input({ required: true }) entityType!: CollaborationEntityType;
  @Input({ required: true }) entityId!: number;
  @Input() showProofUpload = false;

  comments: RecordComment[] = [];
  attachments: RecordAttachment[] = [];
  commentMessage = '';
  fileDescription = '';
  selectedFile: File | null = null;
  isSavingComment = false;
  isUploadingFile = false;
  panelError = '';
  previewUrls = new Map<number, string>();
  failedPreviewIds = new Set<number>();

  constructor(
    private commentService: CommentService,
    private attachmentService: AttachmentService,
    private authService: AuthService,
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['entityId'] || changes['entityType']) {
      this.loadPanel();
    }
  }

  ngOnDestroy(): void {
    this.clearPreviewUrls();
  }

  loadPanel(): void {
    if (!this.entityType || !this.entityId) {
      return;
    }

    this.panelError = '';
    this.failedPreviewIds.clear();
    this.commentService.getComments(this.entityType, this.entityId).subscribe({
      next: (comments) => (this.comments = comments),
      error: (error) => {
        this.panelError = getApiErrorMessage(error, 'Comments could not be loaded.');
      },
    });
    this.attachmentService.getAttachments(this.entityType, this.entityId).subscribe({
      next: (attachments) => {
        this.attachments = attachments;
        this.loadImagePreviews();
      },
      error: (error) => {
        this.panelError = getApiErrorMessage(error, 'Files could not be loaded.');
      },
    });
  }

  addComment(): void {
    const message = this.commentMessage.trim();

    if (!message || this.isSavingComment || !this.canEditCollaboration) {
      return;
    }

    this.isSavingComment = true;
    this.panelError = '';
    this.commentService.addComment(this.entityType, this.entityId, message).subscribe({
      next: (comment) => {
        this.comments = [...this.comments, comment];
        this.commentMessage = '';
        this.isSavingComment = false;
      },
      error: (error) => {
        this.panelError = getApiErrorMessage(error, 'Comment could not be added.');
        this.isSavingComment = false;
      },
    });
  }

  chooseFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
  }

  uploadFile(isProof = false): void {
    if (!this.selectedFile || this.isUploadingFile || !this.canEditCollaboration) {
      return;
    }

    this.isUploadingFile = true;
    this.panelError = '';
    this.attachmentService
      .uploadAttachment(this.entityType, this.entityId, this.selectedFile, {
        description: this.fileDescription,
        isProof,
      })
      .subscribe({
        next: (attachment) => {
          this.attachments = [attachment, ...this.attachments];
          this.loadImagePreviews();
          this.selectedFile = null;
          this.fileDescription = '';
          this.isUploadingFile = false;
        },
        error: (error) => {
          this.panelError = getApiErrorMessage(error, 'File could not be uploaded.');
          this.isUploadingFile = false;
        },
      });
  }

  deleteComment(comment: RecordComment): void {
    this.commentService.deleteComment(comment.id).subscribe({
      next: () => {
        this.comments = this.comments.filter((current) => current.id !== comment.id);
      },
      error: (error) => {
        this.panelError = getApiErrorMessage(error, 'Comment could not be deleted.');
      },
    });
  }

  deleteAttachment(attachment: RecordAttachment): void {
    this.attachmentService.deleteAttachment(attachment.id).subscribe({
      next: () => {
        this.attachments = this.attachments.filter(
          (current) => current.id !== attachment.id,
        );
        this.loadImagePreviews();
      },
      error: (error) => {
        this.panelError = getApiErrorMessage(error, 'File could not be deleted.');
      },
    });
  }

  downloadAttachment(attachment: RecordAttachment): void {
    this.attachmentService.downloadAttachment(attachment.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = attachment.originalName;
        anchor.click();
        URL.revokeObjectURL(url);
      },
      error: (error) => {
        this.panelError = getApiErrorMessage(error, 'File could not be opened.');
      },
    });
  }

  canDeleteComment(comment: RecordComment): boolean {
    const currentUser = this.authService.getCurrentUser();

    return (
      !!currentUser &&
      this.canEditCollaboration &&
      (comment.createdByUserId === currentUser.id ||
        currentUser.isOwner ||
        ['Admin', 'Manager'].includes(currentUser.role))
    );
  }

  canDeleteAttachment(attachment: RecordAttachment): boolean {
    const currentUser = this.authService.getCurrentUser();

    return (
      !!currentUser &&
      this.canEditCollaboration &&
      (attachment.uploadedByUserId === currentUser.id ||
        currentUser.isOwner ||
        ['Admin', 'Manager'].includes(currentUser.role))
    );
  }

  get canEditCollaboration(): boolean {
    const moduleKey = this.getModuleKey(this.entityType);

    return !!moduleKey && this.authService.canEditModule(moduleKey);
  }

  isImage(attachment: RecordAttachment): boolean {
    return attachment.mimeType.startsWith('image/');
  }

  hasPreviewFailed(attachment: RecordAttachment): boolean {
    return this.failedPreviewIds.has(attachment.id);
  }

  getPreviewUrl(attachment: RecordAttachment): string {
    return this.previewUrls.get(attachment.id) ?? '';
  }

  formatFileSize(size: number): string {
    if (size < 1024 * 1024) {
      return `${Math.max(1, Math.round(size / 1024))} KB`;
    }

    return `${(size / 1024 / 1024).toFixed(1)} MB`;
  }

  private loadImagePreviews(): void {
    this.clearPreviewUrls();
    this.failedPreviewIds.clear();

    this.attachments.filter((attachment) => this.isImage(attachment)).forEach((attachment) => {
      this.attachmentService.downloadAttachment(attachment.id).subscribe({
        next: (blob) => {
          this.previewUrls.set(attachment.id, URL.createObjectURL(blob));
        },
        error: () => {
          this.failedPreviewIds.add(attachment.id);
        },
      });
    });
  }

  private clearPreviewUrls(): void {
    this.previewUrls.forEach((url) => URL.revokeObjectURL(url));
    this.previewUrls.clear();
  }

  private getModuleKey(entityType: CollaborationEntityType): ModuleKey | null {
    const moduleKeys: Partial<Record<CollaborationEntityType, ModuleKey>> = {
      order: 'orders',
      productionJob: 'productionJobs',
      task: 'tasks',
      item: 'items',
      supplier: 'suppliers',
      purchaseOrder: 'purchaseOrders',
      return: 'returns',
      quotation: 'quotations',
      shipment: 'shipments',
    };

    return moduleKeys[entityType] ?? null;
  }
}
