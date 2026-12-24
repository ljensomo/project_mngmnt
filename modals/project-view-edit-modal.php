<!-- Edit Project Modal -->
<div class="modal fade" id="edit-project-modal" tabindex="-1" aria-labelledby="editProjectLabel" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg" style="border-radius: 16px;">
            <div class="modal-header border-0 pb-0 pt-4 px-4">
                <h5 class="modal-title fw-bold text-dark" id="editProjectLabel">
                    <i class="fas fa-pen-to-square me-2 text-primary"></i>Edit Project Details
                </h5>
                <button type="button" class="btn-close shadow-none" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>

            <form id="edit-project-form">
                <input type="hidden" name="id" id="edit-project-id">
                <div class="modal-body p-4">
                    <div class="mb-3">
                        <div class="pms-project-icon-picker" data-mode="edit-view"></div>
                    </div>

                    <div class="row g-3 mb-3">
                        <div class="col-md-7">
                            <label for="edit-project-name" class="form-label small fw-bold text-muted text-uppercase">Project Name</label>
                            <input type="text" class="form-control bg-light border-0 py-2 shadow-none rounded-3" id="edit-project-name" name="name" required>
                        </div>
                        <div class="col-md-5">
                            <label for="edit-project-type" class="form-label small fw-bold text-muted text-uppercase">Project Type</label>
                            <select class="form-select bg-light border-0 py-2 shadow-none rounded-3" id="edit-project-type" name="project_type" required>
                                <option value="Personal">Personal</option>
                                <option value="Freelance">Freelance</option>
                            </select>
                        </div>
                    </div>

                    <div class="mb-3">
                        <label for="edit-project-description" class="form-label small fw-bold text-muted text-uppercase">Description</label>
                        <textarea class="form-control bg-light border-0 py-2 shadow-none rounded-3" id="edit-project-description" name="description" rows="3" required style="resize: none;"></textarea>
                    </div>

                    <div class="row g-3">
                        <div class="col-md-7">
                            <label for="edit-project-phase" class="form-label small fw-bold text-muted text-uppercase">Status / Phase</label>
                            <select class="form-select bg-light border-0 py-2 shadow-none rounded-3" id="edit-project-phase" name="phase" required>
                                <option value="1">Planning</option>
                                <option value="2">Design</option>
                                <option value="3">Development</option>
                                <option value="4">Testing</option>
                                <option value="5">Deployment</option>
                                <option value="6">Maintenance</option>
                                <option value="7">Closed</option>
                            </select>
                        </div>
                        <div class="col-md-5">
                            <label for="edit-project-start" class="form-label small fw-bold text-muted text-uppercase">Project Start</label>
                            <input type="date" class="form-control bg-light border-0 py-2 shadow-none rounded-3" id="edit-project-start" name="start_date">
                        </div>

                        <div class="col-12">
                            <label for="edit-project-repo-path" class="form-label small fw-bold text-muted text-uppercase">
                                Local Codebase Path <span class="text-lowercase fw-normal">(optional)</span>
                            </label>
                            <div class="input-group">
                                <span class="input-group-text bg-light border-0 text-muted" style="border-radius: 8px 0 0 8px;">
                                    <i class="fas fa-folder-tree"></i>
                                </span>
                                <input type="text" class="form-control bg-light border-0 py-2 shadow-none font-monospace repo-path-input" id="edit-project-repo-path" name="repo_path" data-status="#edit-project-repo-path-status" placeholder="Select folder or paste path (e.g. C:\xampp\htdocs\my_project)" style="font-size: 0.84rem;">
                                <button type="button" class="btn btn-light border btn-browse-repo-path" data-input="#edit-project-repo-path" data-status="#edit-project-repo-path-status" style="border-radius: 0 8px 8px 0; font-size: 0.8rem;">
                                    <i class="fas fa-folder-open me-1 text-primary"></i>Select Folder
                                </button>
                            </div>
                            <small id="edit-project-repo-path-status" class="d-block mt-1" style="font-size: 0.74rem;">
                                <span class="text-muted">Optional: point to a local folder (e.g. C:\xampp\htdocs\my_app).</span>
                            </small>
                        </div>

                        <div class="col-12">
                            <label for="edit-project-main-branch" class="form-label small fw-bold text-muted text-uppercase">
                                Main Release Branch <span class="text-lowercase fw-normal">(target branch when releasing versions)</span>
                            </label>
                            <div class="input-group">
                                <span class="input-group-text bg-light border-0 text-muted" style="border-radius: 8px 0 0 8px;">
                                    <i class="fas fa-code-branch"></i>
                                </span>
                                <input type="text" class="form-control bg-light border-0 py-2 shadow-none font-monospace" id="edit-project-main-branch" name="main_branch" value="main" placeholder="e.g. main, master, production" style="font-size: 0.84rem; border-radius: 0 8px 8px 0;">
                            </div>
                        </div>
                    </div>
                </div>

                <div class="modal-footer border-0 p-4 pt-0">
                    <button type="button" class="btn btn-sm btn-light border rounded-pill px-4" data-bs-dismiss="modal">Cancel</button>
                    <button type="submit" class="btn btn-sm btn-primary rounded-pill px-4 fw-semibold shadow-sm">Save Changes</button>
                </div>
            </form>
        </div>
    </div>
</div>

<!-- Add / Edit Stakeholder Modal -->
<div class="modal fade" id="stakeholder-modal" tabindex="-1" aria-labelledby="stakeholderModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg" style="border-radius: 16px;">
            <div class="modal-header border-0 pb-0 pt-4 px-4">
                <h5 class="modal-title fw-bold text-dark" id="stakeholderModalLabel">
                    <i class="fas fa-user-plus me-2 text-primary"></i>Add Stakeholder
                </h5>
                <button type="button" class="btn-close shadow-none" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>

            <form id="stakeholder-form">
                <input type="hidden" name="id" id="stakeholder-id" value="">
                <input type="hidden" name="project_id" id="stakeholder-project-id">
                <div class="modal-body p-4">
                    <div class="mb-3 position-relative">
                        <label for="stakeholder-name" class="form-label small fw-bold text-muted text-uppercase">Full Name</label>
                        <div class="input-group">
                            <span class="input-group-text bg-light border-0 text-muted" style="border-radius: 8px 0 0 8px;">
                                <i class="fas fa-magnifying-glass"></i>
                            </span>
                            <input type="text"
                                   class="form-control bg-light border-0 py-2 shadow-none"
                                   id="stakeholder-name"
                                   name="name"
                                   placeholder="Search existing stakeholders/users or enter name..."
                                   autocomplete="off"
                                   required
                                   style="border-radius: 0 8px 8px 0;">
                        </div>
                        <div class="dropdown-menu w-100 pms-autocomplete-menu" id="stakeholder-suggestions-menu" role="listbox" aria-label="Stakeholder and user suggestions"></div>
                        <small class="text-muted d-block mt-1" style="font-size: 0.72rem;">
                            Type to search existing stakeholders or registered users, or add a new name.
                        </small>
                    </div>
                    <div class="row g-3 mb-3">
                        <div class="col-md-7">
                            <label for="stakeholder-role" class="form-label small fw-bold text-muted text-uppercase">Role / Title</label>
                            <input type="text" class="form-control bg-light border-0 py-2 shadow-none rounded-3" id="stakeholder-role" name="role" placeholder="e.g. Product Owner, Client, Sponsor">
                        </div>
                        <div class="col-md-5">
                            <label for="stakeholder-status" class="form-label small fw-bold text-muted text-uppercase">Status</label>
                            <select class="form-select bg-light border-0 py-2 shadow-none rounded-3" id="stakeholder-status" name="status" required>
                                <option value="Active" selected>Active</option>
                                <option value="Inactive">Inactive</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label for="stakeholder-email" class="form-label small fw-bold text-muted text-uppercase">Email / Contact <span class="text-lowercase fw-normal">(optional)</span></label>
                        <input type="email" class="form-control bg-light border-0 py-2 shadow-none rounded-3" id="stakeholder-email" name="email" placeholder="name@example.com">
                    </div>
                </div>

                <div class="modal-footer border-0 p-4 pt-0">
                    <button type="button" class="btn btn-sm btn-light border rounded-pill px-4" data-bs-dismiss="modal">Cancel</button>
                    <button type="submit" class="btn btn-sm btn-primary rounded-pill px-4 fw-semibold shadow-sm" id="stakeholder-submit-btn">Add Stakeholder</button>
                </div>
            </form>
        </div>
    </div>
</div>

<!-- Phase Milestones Modal -->
<div class="modal fade" id="milestones-modal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg" style="border-radius: 16px;">
            <div class="modal-header border-0 pb-0 pt-4 px-4">
                <h5 class="modal-title fw-bold text-dark">
                    <i class="fas fa-calendar-alt me-2 text-primary"></i>Update Phase Target Dates
                </h5>
                <button type="button" class="btn-close shadow-none" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body p-4">
                <form id="form-update-milestones">
                    <input type="hidden" name="project_id" id="milestone-project-id">
                    <div class="d-flex flex-column gap-3">
                        <?php
                        $phases = [
                            1 => 'Planning',
                            2 => 'Design',
                            3 => 'Development',
                            4 => 'Testing',
                            5 => 'Deployment',
                            6 => 'Maintenance',
                            7 => 'Closed'
                        ];
                        foreach ($phases as $id => $name):
                        ?>
                        <div class="row align-items-center">
                            <div class="col-5">
                                <label class="small fw-semibold text-secondary"><?= $name ?></label>
                            </div>
                            <div class="col-7">
                                <input type="date" class="form-control form-control-sm bg-light border-0 py-2 rounded-3" id="milestone<?= $id ?>" name="milestone[<?= $id ?>]">
                            </div>
                        </div>
                        <?php endforeach; ?>
                    </div>
                </form>
            </div>
            <div class="modal-footer border-0 p-4 pt-0">
                <button type="button" class="btn btn-sm btn-light border rounded-pill px-4" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" form="form-update-milestones" class="btn btn-sm btn-primary rounded-pill px-4 fw-semibold shadow-sm">Save Dates</button>
            </div>
        </div>
    </div>
</div>
