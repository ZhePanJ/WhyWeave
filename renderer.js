const nameInput = document.getElementById('space-name');
const repositoryList = document.getElementById('repository-list');
const repositoryEmpty = document.getElementById('repository-empty');
const repositoryCount = document.getElementById('repository-count');
const addRepositoryButton = document.getElementById('add-repository-button');
const createSpaceButton = document.getElementById('create-space-button');
const cancelCreateSpace = document.getElementById('cancel-create-space');
const spaceError = document.getElementById('space-error');
const operationStatus = document.getElementById('operation-status');

const repositories = [];
let isCreatingSpace = false;

function showSpaceError(message) {
  spaceError.textContent = message;
  spaceError.hidden = !message;
}

function getRepositoryName(repositoryPath) {
  return repositoryPath.split(/[\\/]/).filter(Boolean).at(-1) || repositoryPath;
}

function getRepositoryKey(repositoryPath) {
  const normalizedPath = repositoryPath.replace(/[\\/]+$/, '');
  return window.whyWeave.platform === 'win32' ? normalizedPath.toLowerCase() : normalizedPath;
}

function renderRepositories() {
  repositoryList.replaceChildren();
  repositoryEmpty.hidden = repositories.length > 0;
  repositoryList.append(repositoryEmpty);

  if (repositories.length === 0) {
    repositoryCount.textContent = '尚未添加仓库';
  } else {
    repositoryCount.textContent = `已添加 ${repositories.length} 个仓库`;
  }

  repositories.forEach((repository, index) => {
    const item = document.createElement('article');
    item.className = 'repository-item';

    const details = document.createElement('div');
    details.className = 'repository-details';

    const name = document.createElement('strong');
    name.textContent = getRepositoryName(repository.path);

    const path = document.createElement('span');
    path.className = 'repository-path';
    path.textContent = repository.path;

    const branch = document.createElement('span');
    branch.className = 'repository-branch';
    branch.textContent = repository.branch
      ? `Git 分支：${repository.branch}`
      : `Git 分支：分离 HEAD${repository.head ? `（${repository.head}）` : ''}`;

    const removeButton = document.createElement('button');
    removeButton.className = 'remove-repository-button';
    removeButton.type = 'button';
    removeButton.textContent = '移除';
    removeButton.setAttribute('aria-label', `移除仓库 ${getRepositoryName(repository.path)}`);
    removeButton.addEventListener('click', () => {
      repositories.splice(index, 1);
      showSpaceError('');
      renderRepositories();
    });

    details.append(name, path, branch);
    item.append(details, removeButton);
    repositoryList.append(item);
  });

  createSpaceButton.disabled = isCreatingSpace || !nameInput.value.trim() || repositories.length === 0;
}

function resetSpaceForm() {
  nameInput.value = '';
  repositories.splice(0, repositories.length);
  showSpaceError('');
  renderRepositories();
}

nameInput.addEventListener('input', () => {
  showSpaceError('');
  renderRepositories();
});

addRepositoryButton.addEventListener('click', async () => {
  addRepositoryButton.disabled = true;
  showSpaceError('');

  try {
    const result = await window.whyWeave.pickRepository();
    if (!result.ok) {
      if (!result.canceled) showSpaceError(result.message);
      return;
    }

    const repository = result.repository;
    const repositoryKey = getRepositoryKey(repository.path);
    if (repositories.some((item) => getRepositoryKey(item.path) === repositoryKey)) {
      showSpaceError('这个代码仓库已经添加到当前项目空间。');
      return;
    }

    repositories.push(repository);
    renderRepositories();
  } catch {
    showSpaceError('选择仓库时发生错误，请重试。');
  } finally {
    addRepositoryButton.disabled = false;
  }
});

createSpaceButton.addEventListener('click', async () => {
  if (createSpaceButton.disabled) return;

  isCreatingSpace = true;
  createSpaceButton.textContent = '正在创建…';
  showSpaceError('');
  renderRepositories();

  try {
    const result = await window.whyWeave.createSpace({
      name: nameInput.value,
      repositories,
    });

    if (!result.ok) {
      showSpaceError(result.message);
      return;
    }

    operationStatus.textContent = `项目空间“${result.space.name}”已创建。元数据保存在：${result.space.metadataPath}`;
    operationStatus.hidden = false;
    resetSpaceForm();
    window.location.hash = '';
  } catch {
    showSpaceError('创建项目空间时发生错误，请重试。');
  } finally {
    isCreatingSpace = false;
    createSpaceButton.textContent = '创建并打开';
    renderRepositories();
  }
});

cancelCreateSpace.addEventListener('click', resetSpaceForm);

renderRepositories();
