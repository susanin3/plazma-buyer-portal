import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import order from "./order.json";
import { formatMoney, itemsForStage, summarize } from "./domain.mjs";
import { Icon, type IconName } from "./icons";
import "./styles.css";

type Stage = "received" | "selecting" | "approval" | "preparing" | "shipped";
type Filter = "all" | "matched" | "pending";
type Page = "order" | "documents";
type Item = (typeof order.items)[number];

const stages: {
  id: Stage;
  label: string;
  short: string;
  title: string;
  description: string;
  icon: IconName;
}[] = [
  {
    id: "received",
    label: "Заявка получена",
    short: "Получена",
    title: "Ваша заявка у нас",
    description:
      "Проверяем список товаров. Следующий шаг — подобрать предложения поставщиков.",
    icon: "file",
  },
  {
    id: "selecting",
    label: "Подбираем товары",
    short: "Подбор товаров",
    title: "Подбираем товары для вас",
    description:
      "Уже нашли 9 из 10 позиций. Уточняем наличие и стоимость оставшейся.",
    icon: "search",
  },
  {
    id: "approval",
    label: "На согласовании",
    short: "Согласование",
    title: "Предложение готово к согласованию",
    description:
      "Подобрали 9 позиций. Для десятой пока нет предложения — она не включена в счёт.",
    icon: "file",
  },
  {
    id: "preparing",
    label: "Готовим к отгрузке",
    short: "Подготовка",
    title: "Готовим ваш заказ к отгрузке",
    description:
      "Предложение на 9 позиций согласовано. Сроки отгрузки отсчитываются после оплаты.",
    icon: "cube",
  },
  {
    id: "shipped",
    label: "Заказ отгружен",
    short: "Отгружено",
    title: "Ваш заказ отгружен",
    description:
      "Все 9 согласованных позиций переданы в доставку. Спасибо, что выбрали нас.",
    icon: "truck",
  },
];
const invoiceUrl = `${import.meta.env.BASE_URL}materials/invoice-demo.pdf`;

function DownloadButton({
  primary = false,
  full = false,
  label = "Скачать счёт",
}: {
  primary?: boolean;
  full?: boolean;
  label?: string;
}) {
  return (
    <a
      className={`button ${primary ? "button-primary" : "button-outline"} ${full ? "full-width" : ""}`}
      href={invoiceUrl}
      download={order.invoice.filename}
    >
      <Icon name="download" size={18} />
      {label}
    </a>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => {
      dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal-title">
        <h2>{title}</h2>
        <button
          className="icon-button"
          aria-label="Закрыть окно"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

function App() {
  const [stage, setStage] = useState<Stage>("selecting");
  const [paid, setPaid] = useState(false);
  const [page, setPage] = useState<Page>("order");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [demoOpen, setDemoOpen] = useState(false);
  const [modal, setModal] = useState<"support" | "approve" | null>(null);
  const [notice, setNotice] = useState("");
  const activeIndex = stages.findIndex((item) => item.id === stage);
  const current = stages[activeIndex];
  const items = itemsForStage(order.items, stage) as Item[];
  const summary = summarize(items);
  const isPartial = activeIndex < 2;
  const visibleItems = items.filter((item) => {
    const matchesFilter =
      filter === "all" ||
      (filter === "matched"
        ? item.status === "matched"
        : item.status !== "matched");
    const text =
      `${item.clientName} ${item.supplierName ?? ""} ${item.supplierSku ?? ""}`.toLocaleLowerCase(
        "ru",
      );
    return matchesFilter && text.includes(query.trim().toLocaleLowerCase("ru"));
  });

  function changeStage(value: Stage) {
    setStage(value);
    setFilter("all");
    setNotice("");
    // A shipped scenario must have a completed payment; other stages preserve the independent payment state.
    if (value === "shipped") setPaid(true);
    if (value === "received") setPaid(false);
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Перейти к содержимому
      </a>
      <aside className="sidebar" aria-label="Основная навигация">
        <a
          href="#"
          className="brand"
          aria-label="Плазма — кабинет покупателя"
          onClick={(event) => {
            event.preventDefault();
            setPage("order");
          }}
        >
          <span className="brand-symbol">
            <Icon name="cube" size={26} />
          </span>
          <span>
            плазма<span className="brand-dot">.</span>
          </span>
        </a>
        <div className="workspace-label">КАБИНЕТ ПОКУПАТЕЛЯ</div>
        <nav>
          <button
            className={`nav-item ${page === "order" ? "active" : ""}`}
            onClick={() => setPage("order")}
            aria-current={page === "order" ? "page" : undefined}
          >
            <Icon name="grid" />
            Мои заявки<span className="nav-count">1</span>
          </button>
          <button
            className={`nav-item ${page === "documents" ? "active" : ""}`}
            onClick={() => setPage("documents")}
            aria-current={page === "documents" ? "page" : undefined}
          >
            <Icon name="file" />
            Документы
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon">
              <Icon name="help" size={22} />
            </span>
            <h3>Мы на связи</h3>
            <p>
              Поможем разобраться
              <br />с вашей заявкой
            </p>
            <button onClick={() => setModal("support")}>
              Связаться с нами <Icon name="arrow" size={16} />
            </button>
          </div>
          <div className="sidebar-footer">
            <span className="status-dot" />
            Учебный кабинет
            <Icon name="info" size={14} />
          </div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <span className="topbar-title">Личный кабинет</span>
          <div className="profile">
            <span className="avatar">УП</span>
            <div>
              <strong>Учебный покупатель</strong>
              <span>Организация</span>
            </div>
            <Icon name="building" size={19} />
          </div>
        </header>
        <main id="main">
          <div className="breadcrumbs">
            <button onClick={() => setPage("order")}>Мои заявки</button>
            <Icon name="chevron" size={13} />
            <span>
              {page === "order" ? `Заявка № ${order.number}` : "Документы"}
            </span>
          </div>
          <div className="page-heading">
            <div>
              <div className="eyebrow">ВАШИ ЗАКУПКИ ПОД КОНТРОЛЕМ</div>
              <h1>
                {page === "order" ? (
                  <>
                    Заявка <span>№ {order.number}</span>
                  </>
                ) : (
                  "Документы"
                )}
              </h1>
              <p>
                {page === "order"
                  ? "Все товары, условия и документы — в одном месте."
                  : "Счёт по вашей заявке. Доступен для скачивания в PDF."}
              </p>
            </div>
            {page === "order" && stage !== "received" && <DownloadButton />}
          </div>

          <div className="demo-bar">
            <span className="demo-tag">ДЕМО</span>
            <span>Посмотрите, как меняется заявка</span>
            <button
              onClick={() => setDemoOpen(!demoOpen)}
              aria-expanded={demoOpen}
              aria-controls="demo-settings"
            >
              <Icon name="settings" size={15} />
              Сменить состояние
              <Icon
                name="down"
                size={14}
                className={demoOpen ? "rotate" : ""}
              />
            </button>
          </div>
          {demoOpen && (
            <div className="demo-settings" id="demo-settings">
              <label>
                Обработка заявки
                <select
                  aria-label="Обработка заявки"
                  value={stage}
                  onChange={(event) => changeStage(event.target.value as Stage)}
                >
                  {stages.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Оплата
                <select
                  aria-label="Оплата"
                  value={paid ? "paid" : "unpaid"}
                  disabled={stage === "shipped" || stage === "received"}
                  onChange={(event) => setPaid(event.target.value === "paid")}
                >
                  <option value="unpaid">Не оплачен</option>
                  <option value="paid">Оплачен</option>
                </select>
              </label>
              <p>
                Состояния демонстрационные. Отгрузка возможна после оплаты.
                Обновление страницы сбросит изменения.
              </p>
            </div>
          )}

          {page === "order" ? (
            <>
              <section
                className="status-card"
                aria-labelledby="status-title"
                aria-live="polite"
              >
                <div className="status-top">
                  <div className="status-heading">
                    <div className="status-symbol">
                      <Icon name={current.icon} size={25} />
                    </div>
                    <div>
                      <div className="status-kicker">
                        СТАТУС ЗАЯВКИ <span className="live-dot" />
                      </div>
                      <h2 id="status-title">{current.title}</h2>
                      <p>{current.description}</p>
                    </div>
                  </div>
                  <span className="status-pill">
                    <span />
                    {current.label}
                  </span>
                </div>
                <ol className="stepper">
                  {stages.map((item, index) => (
                    <li
                      key={item.id}
                      className={
                        index < activeIndex
                          ? "complete"
                          : index === activeIndex
                            ? "current"
                            : ""
                      }
                      aria-current={index === activeIndex ? "step" : undefined}
                    >
                      <span className="step-marker">
                        {index < activeIndex ? (
                          <Icon name="check" size={14} />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span>{item.short}</span>
                    </li>
                  ))}
                </ol>
                <div className="status-note">
                  <Icon name="info" size={16} />
                  <span>
                    {stage === "approval"
                      ? "Проверьте подобранные товары и согласуйте предложение на 9 позиций."
                      : stage === "preparing"
                        ? paid
                          ? "Оплата получена. Комплектуем согласованные товары к отгрузке."
                          : "Предложение согласовано. Ожидаем оплату, чтобы начать отсчёт срока отгрузки."
                        : stage === "shipped"
                          ? "Обработка заявки завершена. Учебный сценарий доставки."
                          : "Сейчас от вас ничего не требуется. Мы обновим предложение, когда закончим подбор."}
                  </span>
                </div>
              </section>

              <div className="content-grid">
                <section
                  className="products card"
                  aria-labelledby="products-title"
                >
                  <div className="section-heading">
                    <div>
                      <h2 id="products-title">
                        Товары в заявке <span className="count-badge">10</span>
                      </h2>
                      <p>Ваш запрос и подобранные предложения поставщиков</p>
                    </div>
                    <span className="match-progress">
                      {summary.pricedCount} из 10 подобрано
                    </span>
                  </div>
                  <div className="table-tools">
                    <div className="tabs" aria-label="Фильтр позиций">
                      <button
                        className={filter === "all" ? "selected" : ""}
                        aria-pressed={filter === "all"}
                        onClick={() => setFilter("all")}
                      >
                        Все <span>10</span>
                      </button>
                      <button
                        className={filter === "matched" ? "selected" : ""}
                        aria-pressed={filter === "matched"}
                        onClick={() => setFilter("matched")}
                      >
                        Подобраны <span>{summary.pricedCount}</span>
                      </button>
                      <button
                        className={filter === "pending" ? "selected" : ""}
                        aria-pressed={filter === "pending"}
                        onClick={() => setFilter("pending")}
                      >
                        {isPartial ? "В подборе" : "Без предложения"}{" "}
                        <span>{summary.pendingCount}</span>
                      </button>
                    </div>
                    <label className="search-field">
                      <Icon name="search" size={17} />
                      <input
                        type="search"
                        placeholder="Найти товар"
                        aria-label="Найти товар"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                      />
                    </label>
                  </div>
                  <div className="table-container">
                    <table>
                      <thead>
                        <tr>
                          <th className="row-number">№</th>
                          <th>Товар / предложение поставщика</th>
                          <th className="numeric quantity-column">Кол-во</th>
                          <th className="numeric">Цена, ₽</th>
                          <th className="numeric">Сумма, ₽</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleItems.map((item) => (
                          <ProductRow key={item.id} item={item} />
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {visibleItems.length === 0 && (
                    <div className="empty-state">
                      <Icon name="search" size={28} />
                      <h3>Товары не найдены</h3>
                      <p>Измените запрос или выберите другой фильтр.</p>
                      <button
                        className="text-button"
                        onClick={() => {
                          setQuery("");
                          setFilter("all");
                        }}
                      >
                        Сбросить поиск и фильтр
                      </button>
                    </div>
                  )}
                  <div className="table-footer">
                    <span>Показано {visibleItems.length} из 10 позиций</span>
                    <span>
                      <span className="green-dot" />
                      Предложение поставщика
                    </span>
                  </div>
                </section>

                <aside className="order-details" aria-label="Итог и реквизиты">
                  <section className="summary-card card">
                    <div className="summary-title">
                      <h2>Итого по заявке</h2>
                      <span className={`payment-pill ${paid ? "paid" : ""}`}>
                        <span />
                        {paid ? "Оплачен" : "Не оплачен"}
                      </span>
                    </div>
                    <div className="total-label">
                      {isPartial
                        ? "По подобранным позициям"
                        : stage === "approval"
                          ? "По предложению на согласование"
                          : "По согласованным позициям"}
                    </div>
                    <div className="total-amount">
                      {summary.pricedCount
                        ? formatMoney(summary.totalKopecks)
                        : "Уточняем"}
                    </div>
                    <div className="summary-lines">
                      <div>
                        <span>Подобрано</span>
                        <strong>{summary.pricedCount} из 10 позиций</strong>
                      </div>
                      <div>
                        <span>
                          {isPartial ? "Ожидают подбора" : "Не включено в счёт"}
                        </span>
                        <strong>
                          {summary.pendingCount === 1
                            ? "1 позиция"
                            : `${summary.pendingCount} позиций`}
                        </strong>
                      </div>
                    </div>
                    <div className="amount-note">
                      <Icon name="info" size={16} />
                      <p>
                        {isPartial
                          ? "Это предварительная сумма. Стоимость оставшихся товаров добавится после подбора."
                          : "Сумма только за 9 подобранных позиций. Позиция № 10 не включена в предложение и счёт."}
                      </p>
                    </div>
                    {stage === "approval" && (
                      <button
                        className="button button-primary full-width approve-button"
                        onClick={() => setModal("approve")}
                      >
                        <Icon name="check" size={18} />
                        Согласовать 9 позиций
                      </button>
                    )}
                    {stage === "received" ? (
                      <p className="invoice-pending">
                        <Icon name="clock" size={16} />
                        Счёт появится после подбора товаров
                      </p>
                    ) : (
                      <>
                        <DownloadButton primary={stage !== "approval"} full />
                        <div className="pdf-caption">
                          <span>PDF</span>Счёт № {order.invoice.number}
                        </div>
                        <p className="training-note">
                          Учебный счёт, не для оплаты
                        </p>
                        {paid && (
                          <p className="pdf-state-note">
                            PDF сохраняет исходный статус «не оплачено». Оплата
                            изменена только в демо.
                          </p>
                        )}
                      </>
                    )}
                  </section>

                  <section className="payer-card card">
                    <div className="section-mini-heading">
                      <span className="small-icon">
                        <Icon name="building" size={18} />
                      </span>
                      <h2>Покупатель и плательщик</h2>
                    </div>
                    <h3>{order.payer.name}</h3>
                    <dl>
                      <div>
                        <dt>ИНН</dt>
                        <dd>{order.payer.inn}</dd>
                      </div>
                      <div>
                        <dt>КПП</dt>
                        <dd>{order.payer.kpp}</dd>
                      </div>
                      <div className="address">
                        <dt>Адрес</dt>
                        <dd>{order.payer.address}</dd>
                      </div>
                    </dl>
                    <div className="payer-email">
                      <Icon name="mail" size={15} />
                      <span>{order.payer.email}</span>
                    </div>
                    <div className="fictional-note">
                      Вымышленные учебные реквизиты
                    </div>
                  </section>

                  <div className="shipping-note">
                    <Icon name="truck" size={22} />
                    <div>
                      <h3>Когда отгрузим?</h3>
                      <p>
                        Срок указан под предложением поставщика и считается в
                        рабочих днях после оплаты.
                      </p>
                    </div>
                  </div>
                </aside>
              </div>
            </>
          ) : stage === "received" ? (
            <section className="documents-card card empty-state">
              <Icon name="file" size={32} />
              <h2>Счёт ещё не сформирован</h2>
              <p>Он появится здесь, когда начнётся подбор товаров.</p>
            </section>
          ) : (
            <section className="documents-card card">
              <div className="section-heading">
                <div>
                  <h2>Счёт по заявке № {order.number}</h2>
                  <p>Учебный документ · не предназначен для оплаты</p>
                </div>
                <span className={`payment-pill ${paid ? "paid" : ""}`}>
                  {paid ? "Оплачен" : "Не оплачен"}
                </span>
              </div>
              <div className="document-row">
                <div className="pdf-icon">
                  <Icon name="file" size={30} />
                  <span>PDF</span>
                </div>
                <div className="document-name">
                  <h3>Счёт № {order.invoice.number}</h3>
                  <p>9 позиций · {formatMoney(order.totalKopecks)}</p>
                  <span>
                    {isPartial
                      ? "Промежуточный счёт по подобранным позициям"
                      : "Счёт на 9 позиций; позиция № 10 исключена"}
                  </span>
                </div>
                <DownloadButton />
              </div>
              <div className="document-notice">
                <Icon name="info" size={18} />
                <p>
                  PDF взят из учебных материалов. В нём указаны только оценённые
                  позиции. Это демонстрационный документ, реальные платежи не
                  принимаются. При смене оплаты PDF не меняется: в исходном
                  документе указан статус «не оплачено».
                </p>
              </div>
            </section>
          )}

          <footer className="main-footer">
            <span>
              © {new Date().getFullYear()} Плазма
              <span className="footer-divider">/</span>Кабинет покупателя
            </span>
            <span>
              <Icon name="info" size={14} />
              Демонстрационные данные
            </span>
          </footer>
        </main>
      </div>

      {notice && (
        <div className="toast" role="status">
          <Icon name="check" size={18} />
          {notice}
          <button
            className="icon-button"
            aria-label="Закрыть уведомление"
            onClick={() => setNotice("")}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
      {modal === "support" && (
        <Modal title="Помощь по заявке" onClose={() => setModal(null)}>
          <div className="modal-illustration">
            <Icon name="help" size={32} />
          </div>
          <p>
            Вы находитесь в учебном кабинете. Здесь можно проверить подбор
            товаров, скачать счёт и попробовать разные этапы обработки заявки.
          </p>
          <div className="modal-info">
            <strong>Как посмотреть другие состояния?</strong>
            <p>
              Нажмите «Сменить состояние» над статусом заявки. Обработка и
              оплата переключаются отдельно.
            </p>
          </div>
          <p className="muted">
            Отправка сообщений менеджеру в прототипе не подключена.
          </p>
          <button
            className="button button-primary full-width"
            onClick={() => {
              setModal(null);
              setDemoOpen(true);
            }}
          >
            Посмотреть состояния
            <Icon name="arrow" size={18} />
          </button>
        </Modal>
      )}
      {modal === "approve" && (
        <Modal title="Согласовать предложение?" onClose={() => setModal(null)}>
          <p>
            Вы подтверждаете{" "}
            <strong>
              9 подобранных позиций на {formatMoney(summary.totalKopecks)}
            </strong>
            . Позиция № 10 «Тройник DN160/110 45°» не входит в предложение и
            счёт.
          </p>
          <div className="modal-info">
            <Icon name="info" size={18} />
            <p>
              Это учебное действие. Данные не отправляются на сервер, оплата не
              выполняется.
            </p>
          </div>
          <div className="modal-actions">
            <button
              className="button button-outline"
              onClick={() => setModal(null)}
            >
              Вернуться к товарам
            </button>
            <button
              className="button button-primary"
              onClick={() => {
                changeStage("preparing");
                setModal(null);
                setNotice("Предложение на 9 позиций согласовано в демо");
              }}
            >
              Подтвердить
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function ProductRow({ item }: { item: Item }) {
  const pending = item.status === "pending";
  const excluded = item.status === "excluded";
  const unknown = item.lineTotalKopecks === null;
  return (
    <tr className={unknown ? "pending-row" : ""}>
      <td className="row-number" data-label="Позиция">
        {String(item.id).padStart(2, "0")}
      </td>
      <td className="product-cell">
        <div className="client-product">{item.clientName}</div>
        {unknown ? (
          <>
            <div className="pending-label">
              <Icon name={pending ? "clock" : "info"} size={14} />
              {excluded ? "Нет предложения" : "Ожидает подбора"}
            </div>
            <div className="pending-description">
              {excluded
                ? "Не включено в предложение и счёт"
                : "Уточняем товар, стоимость и срок отгрузки"}
            </div>
          </>
        ) : (
          <>
            <div className="supplier-product">
              <Icon name="arrow" size={13} />
              <span>{item.supplierName}</span>
            </div>
            <div className="product-meta">
              <span className="sku">{item.supplierSku}</span>
              <span className="shipping-eta">
                <Icon name="truck" size={12} />
                {item.shippingEta}
              </span>
            </div>
          </>
        )}
      </td>
      <td className="numeric quantity-cell" data-label="Количество">
        <strong>{item.quantity}</strong>
        <span>{item.unit}</span>
      </td>
      <td className="numeric price-cell" data-label="Цена, ₽">
        {item.unitPriceKopecks === null ? (
          <span className="unknown-price" aria-label="Цена уточняется">
            —
          </span>
        ) : (
          formatMoney(item.unitPriceKopecks).replace(/\s*₽/, "")
        )}
      </td>
      <td className="numeric line-total" data-label="Сумма, ₽">
        {unknown ? (
          <span className="unknown-price" aria-label="Сумма не определена">
            —
          </span>
        ) : (
          formatMoney(item.lineTotalKopecks!).replace(/\s*₽/, "")
        )}
      </td>
    </tr>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
